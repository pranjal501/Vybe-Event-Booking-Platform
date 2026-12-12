import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { signToken } from '../src/utils/jwt';
import { hashPassword } from '../src/utils/password';

describe('Events API (TDD)', () => {
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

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
        name: 'Normal User',
        email: 'user@vybe.test',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
      },
    });

    adminToken = signToken({ userId: admin.id, email: admin.email, role: 'ADMIN' });
    userToken = signToken({ userId: user.id, email: user.email, role: 'USER' });
  });

  const sampleEvent = (overrides: Record<string, unknown> = {}) => ({
    eventCode: 'VYBE-MUS-001',
    name: 'Midnight Echoes Electronic Live',
    venue: 'NSCI Dome, Mumbai',
    category: 'Music',
    description: 'An immersive electronic music showcase with spatial audio and visual art.',
    eventDateTime: futureDate(10),
    ticketPrice: 79.5,
    totalSeats: 200,
    imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    ...overrides,
  });

  it('allows an admin to create an event and initializes availableSeats = totalSeats', async () => {
    const payload = sampleEvent();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event.eventCode).toBe('VYBE-MUS-001');
    expect(res.body.data.event.totalSeats).toBe(200);
    expect(res.body.data.event.availableSeats).toBe(200);
    expect(Number(res.body.data.event.ticketPrice)).toBe(79.5);
  });

  it('prevents normal users and unauthenticated callers from creating events', async () => {
    const noAuth = await request(app).post('/api/events').send(sampleEvent());
    expect(noAuth.status).toBe(401);

    const userRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent());
    expect(userRes.status).toBe(403);
  });

  it('rejects duplicate eventCode on creation with HTTP 409', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ name: 'Different Name' }));

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);
    expect(dupRes.body.error.message).toMatch(/event code/i);
  });

  it('allows an admin to update an event and rejects duplicate eventCode during update', async () => {
    const ev1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ eventCode: 'CODE-101' }));
    const ev2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ eventCode: 'CODE-102', name: 'Second Event' }));

    const id1 = ev1.body.data.event.id;

    // Updating own details with same eventCode succeeds
    const okUpdate = await request(app)
      .put(`/api/events/${id1}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Midnight Echoes Extended', ticketPrice: 95 });
    expect(okUpdate.status).toBe(200);
    expect(okUpdate.body.data.event.name).toBe('Midnight Echoes Extended');
    expect(Number(okUpdate.body.data.event.ticketPrice)).toBe(95);

    // Updating to another event's code fails with 409
    const dupUpdate = await request(app)
      .put(`/api/events/${id1}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'CODE-102' });
    expect(dupUpdate.status).toBe(409);

    // Normal user cannot update
    const forbidden = await request(app)
      .put(`/api/events/${ev2.body.data.event.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(forbidden.status).toBe(403);
  });

  it('allows admin to delete an event without confirmed bookings and rejects normal users', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());
    const eventId = created.body.data.event.id;

    const forbidden = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);

    const fetchDeleted = await request(app).get(`/api/events/${eventId}`);
    expect(fetchDeleted.status).toBe(404);
  });

  it('supports listing, pagination, search by name/venue, category, date range, price range, and sorting', async () => {
    const eventsToSeed = [
      sampleEvent({
        eventCode: 'EVT-A',
        name: 'Aurora Synth Night',
        venue: 'Blue Note Hall, Bengaluru',
        category: 'Music',
        eventDateTime: futureDate(5),
        ticketPrice: 45,
      }),
      sampleEvent({
        eventCode: 'EVT-B',
        name: 'Future Stack AI Summit',
        venue: 'Convention Center, Hyderabad',
        category: 'Technology',
        eventDateTime: futureDate(15),
        ticketPrice: 150,
      }),
      sampleEvent({
        eventCode: 'EVT-C',
        name: 'Monochrome Contemporary Theatre',
        venue: 'Prithvi Stage, Mumbai',
        category: 'Theatre',
        eventDateTime: futureDate(25),
        ticketPrice: 85,
      }),
    ];

    for (const ev of eventsToSeed) {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(ev);
    }

    // Listing + Pagination
    const listRes = await request(app).get('/api/events?page=1&limit=2');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.events).toHaveLength(2);
    expect(listRes.body.data.pagination.total).toBe(3);
    expect(listRes.body.data.pagination.totalPages).toBe(2);

    // Search by name
    const byName = await request(app).get('/api/events/search?name=aurora');
    expect(byName.status).toBe(200);
    expect(byName.body.data.events).toHaveLength(1);
    expect(byName.body.data.events[0].eventCode).toBe('EVT-A');

    // Search by venue
    const byVenue = await request(app).get('/api/events/search?venue=prithvi');
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.data.events).toHaveLength(1);
    expect(byVenue.body.data.events[0].eventCode).toBe('EVT-C');

    // Filter by category
    const byCategory = await request(app).get('/api/events/search?category=Technology');
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.data.events).toHaveLength(1);
    expect(byCategory.body.data.events[0].eventCode).toBe('EVT-B');

    // Filter by price range & sort by price desc
    const byPrice = await request(app).get(
      '/api/events/search?minPrice=50&maxPrice=200&sortBy=price&sortOrder=desc',
    );
    expect(byPrice.status).toBe(200);
    expect(byPrice.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'EVT-B',
      'EVT-C',
    ]);

    // Filter by date range
    const startDate = futureDate(10);
    const endDate = futureDate(20);
    const byDate = await request(app).get(
      `/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
    );
    expect(byDate.status).toBe(200);
    expect(byDate.body.data.events).toHaveLength(1);
    expect(byDate.body.data.events[0].eventCode).toBe('EVT-B');
  });
});
