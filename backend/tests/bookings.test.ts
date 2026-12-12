import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { signToken } from '../src/utils/jwt';
import { hashPassword } from '../src/utils/password';

describe('Bookings & Cancellation Business Rules (TDD)', () => {
  let adminToken: string;
  let userAToken: string;
  let userBToken: string;
  let userAId: string;

  const futureDate = (hoursAhead: number) =>
    new Date(Date.now() + hoursAhead * 60 * 60 * 1000);

  beforeEach(async () => {
    const admin = await prisma.user.create({
      data: {
        name: 'Admin',
        email: 'admin@vybe.test',
        passwordHash: await hashPassword('AdminPass123!'),
        role: 'ADMIN',
      },
    });
    const userA = await prisma.user.create({
      data: {
        name: 'User A',
        email: 'usera@vybe.test',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
    const userB = await prisma.user.create({
      data: {
        name: 'User B',
        email: 'userb@vybe.test',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    userAId = userA.id;
    adminToken = signToken({ userId: admin.id, email: admin.email, role: 'ADMIN' });
    userAToken = signToken({ userId: userA.id, email: userA.email, role: 'USER' });
    userBToken = signToken({ userId: userB.id, email: userB.email, role: 'USER' });
  });

  async function createTestEvent(overrides: Record<string, unknown> = {}) {
    return prisma.event.create({
      data: {
        eventCode: 'BOOK-EVT-1',
        name: 'Solaris Resonance',
        venue: 'Jio World Garden, Mumbai',
        category: 'Music',
        description: 'Live electronic orchestral performance under the stars.',
        eventDateTime: futureDate(48),
        ticketPrice: '125.50',
        totalSeats: 10,
        availableSeats: 10,
        imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
        ...overrides,
      },
    });
  }

  it('books single and multiple tickets, reduces availableSeats, and calculates exact decimal totalPrice', async () => {
    const event = await createTestEvent({ ticketPrice: '125.50', totalSeats: 10, availableSeats: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.booking.tickets).toBe(3);
    expect(res.body.data.booking.totalPrice).toBe('376.50');
    expect(res.body.data.booking.status).toBe('CONFIRMED');
    expect(res.body.data.booking.userId).toBe(userAId);
    expect(res.body.data.event.availableSeats).toBe(7);

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.availableSeats).toBe(7);
  });

  it('preserves historical booking totalPrice even if the event ticketPrice is updated later', async () => {
    const event = await createTestEvent({ ticketPrice: '100.00' });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.totalPrice).toBe('200.00');

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 250 });

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(myBookingsRes.status).toBe(200);
    expect(myBookingsRes.body.data.bookings[0].totalPrice).toBe('200.00');
  });

  it('rejects invalid ticket quantities (0, negative, decimal, non-number) without mutating DB', async () => {
    const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });

    for (const badQty of [0, -2, 1.5, 'two']) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: badQty });

      expect(res.status).toBe(400);
    }

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.availableSeats).toBe(10);
  });

  it('rejects bookings when seats are insufficient or event is sold out', async () => {
    const lowSeatEvent = await createTestEvent({
      eventCode: 'LOW-SEAT',
      totalSeats: 5,
      availableSeats: 2,
    });
    const resInsufficient = await request(app)
      .post(`/api/events/${lowSeatEvent.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 3 });

    expect(resInsufficient.status).toBe(409);

    const soldOutEvent = await createTestEvent({
      eventCode: 'SOLD-OUT',
      totalSeats: 5,
      availableSeats: 0,
    });
    const resSoldOut = await request(app)
      .post(`/api/events/${soldOutEvent.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 1 });

    expect(resSoldOut.status).toBe(409);
  });

  it('rejects bookings for past or already-started events using full timestamps', async () => {
    const pastEvent = await createTestEvent({
      eventCode: 'PAST-EVT',
      eventDateTime: new Date(Date.now() - 60 * 1000),
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/started|passed|past/i);
  });

  it('allows owner to cancel confirmed booking before start, restores seats, and blocks double/unauthorized/late cancel', async () => {
    const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.data.booking.id;

    // Another user cannot cancel
    const otherCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(otherCancel.status).toBe(403);

    // Owner cancels cleanly
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('CANCELLED');
    expect(cancelRes.body.data.booking.cancelledAt).toBeTruthy();

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.availableSeats).toBe(10);

    // Double cancellation rejected
    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(doubleCancel.status).toBe(400);

    // Cancellation after event starts rejected
    const startedEvent = await createTestEvent({
      eventCode: 'STARTED-EVT',
      eventDateTime: futureDate(1),
    });
    const lateBooking = await prisma.booking.create({
      data: {
        userId: userAId,
        eventId: startedEvent.id,
        tickets: 1,
        totalPrice: '125.50',
        status: 'CONFIRMED',
      },
    });
    await prisma.event.update({
      where: { id: startedEvent.id },
      data: { eventDateTime: new Date(Date.now() - 5000), availableSeats: 9 },
    });

    const lateCancel = await request(app)
      .post(`/api/bookings/${lateBooking.id}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(lateCancel.status).toBe(400);
  });

  it('prevents deleting an event that has confirmed bookings (Rule 8)', async () => {
    const event = await createTestEvent({ eventCode: 'NO-DEL' });
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ tickets: 2 });

    const delRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(409);
  });
});
