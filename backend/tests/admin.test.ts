import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { signToken } from '../src/utils/jwt';
import { hashPassword } from '../src/utils/password';

describe('Admin Seat Management, Bookings & Dashboard API (TDD)', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;

  beforeEach(async () => {
    const admin = await prisma.user.create({
      data: {
        name: 'Admin VYBE',
        email: 'admin@vybe.test',
        passwordHash: await hashPassword('AdminPass123!'),
        role: 'ADMIN',
      },
    });
    const user = await prisma.user.create({
      data: {
        name: 'Regular Guest',
        email: 'guest@vybe.test',
        passwordHash: await hashPassword('GuestPass123!'),
        role: 'USER',
      },
    });

    userId = user.id;
    adminToken = signToken({ userId: admin.id, email: admin.email, role: 'ADMIN' });
    userToken = signToken({ userId: user.id, email: user.email, role: 'USER' });
  });

  it('blocks normal users and unauthenticated requests from admin endpoints', async () => {
    const unauthDash = await request(app).get('/api/admin/dashboard');
    expect(unauthDash.status).toBe(401);

    const userDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDash.status).toBe(403);

    const userBookings = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userBookings.status).toBe(403);
  });

  it('allows admin to add seats and rejects invalid or excessive seat counts', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'SEAT-ADD-1',
        name: 'Design Systems Conf',
        venue: 'BIEC, Bengaluru',
        category: 'Conferences',
        description: 'Annual conference on design systems.',
        eventDateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        ticketPrice: '150.00',
        totalSeats: 50,
        availableSeats: 40,
        imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      },
    });

    // Normal user cannot add seats
    const userAttempt = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(userAttempt.status).toBe(403);

    // Invalid seat counts rejected
    for (const bad of [0, -5, 2.5, 200000]) {
      const badRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: bad });
      expect(badRes.status).toBe(400);
    }

    // Valid seat addition updates both totalSeats and availableSeats
    const okRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.event.totalSeats).toBe(75);
    expect(okRes.body.data.event.availableSeats).toBe(65);
  });

  it('returns accurate admin dashboard overview metrics and supports admin bookings filters', async () => {
    const futureEvent = await prisma.event.create({
      data: {
        eventCode: 'DASH-1',
        name: 'Future Keynote',
        venue: 'Mumbai',
        category: 'Technology',
        description: 'Tech keynote',
        eventDateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        ticketPrice: '99.99',
        totalSeats: 100,
        availableSeats: 97,
        imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
      },
    });

    const b1 = await prisma.booking.create({
      data: {
        userId,
        eventId: futureEvent.id,
        tickets: 3,
        totalPrice: '299.97',
        status: 'CONFIRMED',
      },
    });

    await prisma.booking.create({
      data: {
        userId,
        eventId: futureEvent.id,
        tickets: 2,
        totalPrice: '199.98',
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data).toEqual({
      totalEvents: 1,
      upcomingEvents: 1,
      totalBookings: 2,
      confirmedBookings: 1,
      confirmedTickets: 3,
      cancelledBookings: 1,
      confirmedRevenue: '299.97',
    });

    const allBookingsRes = await request(app)
      .get(`/api/bookings?status=CONFIRMED&bookingId=${b1.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(allBookingsRes.status).toBe(200);
    expect(allBookingsRes.body.data.bookings).toHaveLength(1);
    expect(allBookingsRes.body.data.bookings[0].id).toBe(b1.id);
    expect(allBookingsRes.body.data.bookings[0].user.passwordHash).toBeUndefined();
  });
});
