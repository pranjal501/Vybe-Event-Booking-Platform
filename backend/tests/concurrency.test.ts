import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { signToken } from '../src/utils/jwt';
import { hashPassword } from '../src/utils/password';

describe('Concurrent Bookings Safety (PostgreSQL Row Locking)', () => {
  it('never oversells when User A requests 4 and User B requests 3 simultaneously for 5 seats', async () => {
    const [userA, userB, event] = await Promise.all([
      prisma.user.create({
        data: {
          name: 'Buyer A',
          email: 'buyera@vybe.test',
          passwordHash: await hashPassword('Password123!'),
          role: 'USER',
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
      }),
      prisma.user.create({
        data: {
          name: 'Buyer B',
          email: 'buyerb@vybe.test',
          passwordHash: await hashPassword('Password123!'),
          role: 'USER',
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
      }),
      prisma.event.create({
        data: {
          eventCode: 'RACE-5',
          name: 'Intimate Acoustic Session',
          venue: 'Studio 4, Delhi',
          category: 'Music',
          description: 'Limited capacity live session.',
          eventDateTime: new Date(Date.now() + 72 * 60 * 60 * 1000),
          ticketPrice: '99.00',
          totalSeats: 5,
          availableSeats: 5,
          imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
        },
      }),
    ]);

    const tokenA = signToken({ userId: userA.id, email: userA.email, role: 'USER' });
    const tokenB = signToken({ userId: userB.id, email: userB.email, role: 'USER' });

    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ tickets: 4 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ tickets: 3 }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    const confirmedBookings = await prisma.booking.findMany({
      where: { eventId: event.id, status: 'CONFIRMED' },
    });

    expect(confirmedBookings).toHaveLength(1);
    const bookedTickets = confirmedBookings[0].tickets;
    expect(refreshedEvent?.availableSeats).toBe(5 - bookedTickets);
    expect(refreshedEvent?.availableSeats).toBeGreaterThanOrEqual(0);
  });

  it('handles 10 simultaneous buyers racing for 4 seats with zero overselling', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'RACE-10',
        name: 'Midnight Techno Warehouse',
        venue: 'Dockyard, Mumbai',
        category: 'Music',
        description: 'High-demand underground showcase.',
        eventDateTime: new Date(Date.now() + 72 * 60 * 60 * 1000),
        ticketPrice: '120.00',
        totalSeats: 4,
        availableSeats: 4,
        imageUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
      },
    });

    const users = await Promise.all(
      Array.from({ length: 10 }, async (_, idx) =>
        prisma.user.create({
          data: {
            name: `Racer ${idx}`,
            email: `racer${idx}@vybe.test`,
            passwordHash: await hashPassword('Password123!'),
            role: 'USER',
            emailVerified: true,
            emailVerifiedAt: new Date(),
          },
        }),
      ),
    );

    const responses = await Promise.all(
      users.map((u) => {
        const token = signToken({ userId: u.id, email: u.email, role: 'USER' });
        return request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 1 });
      }),
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(4);
    expect(conflicts).toHaveLength(6);

    const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshed?.availableSeats).toBe(0);
  });
});
