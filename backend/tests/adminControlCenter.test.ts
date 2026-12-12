import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { signToken } from '../src/utils/jwt';
import { hashPassword } from '../src/utils/password';

describe('Admin Control Center APIs (TDD)', () => {
  let adminToken: string;
  let adminId: string;
  let userToken: string;
  let userId: string;

  beforeEach(async () => {
    const admin = await prisma.user.create({
      data: {
        name: 'Lead Admin',
        email: 'leadadmin@vybe.test',
        passwordHash: await hashPassword('AdminPass123!'),
        role: 'ADMIN',
      },
    });
    const user = await prisma.user.create({
      data: {
        name: 'Kiran Rao',
        email: 'kiran@vybe.test',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
      },
    });

    adminId = admin.id;
    userId = user.id;
    adminToken = signToken({ userId: admin.id, email: admin.email, role: 'ADMIN' });
    userToken = signToken({ userId: user.id, email: user.email, role: 'USER' });
  });

  it('blocks normal users from all Control Center endpoints', async () => {
    const endpoints = [
      '/api/admin/analytics',
      '/api/admin/system-health',
      '/api/admin/database-health',
      '/api/admin/api-routes',
      '/api/admin/api-metrics',
      '/api/admin/activity-logs',
      '/api/admin/users',
      `/api/admin/users/${userId}`,
    ];

    for (const url of endpoints) {
      const res = await request(app)
        .get(url)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    }
  });

  it('lists, searches, filters users, inspects user bookings, and never exposes passwordHash', async () => {
    const res = await request(app)
      .get('/api/admin/users?q=kiran&role=USER')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(1);
    expect(res.body.data.users[0].email).toBe('kiran@vybe.test');
    expect(res.body.data.users[0].passwordHash).toBeUndefined();

    const detailRes = await request(app)
      .get(`/api/admin/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.user.id).toBe(userId);
    expect(detailRes.body.data.user.passwordHash).toBeUndefined();
    expect(Array.isArray(detailRes.body.data.bookings)).toBe(true);
  });

  it('protects against self-demotion and suspending/demoting the last admin while auditing valid changes', async () => {
    // Cannot self-demote
    const selfDemote = await request(app)
      .patch(`/api/admin/users/${adminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' });
    expect(selfDemote.status).toBe(400);

    // Cannot self-suspend
    const selfSuspend = await request(app)
      .patch(`/api/admin/users/${adminId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' });
    expect(selfSuspend.status).toBe(400);

    // Promote Kiran to ADMIN
    const promoteRes = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'ADMIN' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.user.role).toBe('ADMIN');

    // Suspend Kiran and verify Kiran cannot login
    const suspendRes = await request(app)
      .patch(`/api/admin/users/${userId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.user.status).toBe('SUSPENDED');

    const suspendedLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'kiran@vybe.test', password: 'UserPass123!' });
    expect(suspendedLogin.status).toBe(403);

    // Audit logs recorded both actions
    const logsRes = await request(app)
      .get('/api/admin/activity-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs.length).toBeGreaterThanOrEqual(2);
  });

  it('returns real PostgreSQL analytics, system health, and audit logs for event actions', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CC-EVT-1',
        name: 'Control Center Summit',
        venue: 'Mumbai Dome',
        category: 'Technology',
        description: 'Live analytics verification summit.',
        eventDateTime: new Date(Date.now() + 5 * 24 * 3600_000).toISOString(),
        ticketPrice: 120,
        totalSeats: 50,
        imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.data.event.id;

    await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const cancelBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    await request(app)
      .post(`/api/bookings/${cancelBook.body.data.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    const analyticsRes = await request(app)
      .get('/api/admin/analytics?range=30d')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.currency).toBe('INR');
    expect(analyticsRes.body.data.overview.totalUsers).toBe(2);
    expect(analyticsRes.body.data.overview.confirmedBookings).toBe(1);
    expect(analyticsRes.body.data.overview.cancelledBookings).toBe(1);
    expect(analyticsRes.body.data.overview.totalTicketsSold).toBe(2);
    expect(analyticsRes.body.data.overview.confirmedRevenue).toBe('240.00');
    expect(analyticsRes.body.data.charts.eventCategoryDistribution).toHaveLength(1);
    expect(analyticsRes.body.data.charts.mostPopularEvents[0].eventCode).toBe('CC-EVT-1');

    const healthRes = await request(app)
      .get('/api/admin/system-health')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.database.status).toBe('connected');
    expect(JSON.stringify(healthRes.body)).not.toMatch(/JWT_SECRET|DATABASE_URL|postgresql:/i);

    const logsRes = await request(app)
      .get('/api/admin/activity-logs?actionType=EVENT_CREATED')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs).toHaveLength(1);
  });

  it('returns safe database health, migration status, registered API routes, and live API metrics', async () => {
    await request(app).get('/api/events').expect(200);

    const dbHealthRes = await request(app)
      .get('/api/admin/database-health')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dbHealthRes.status).toBe(200);
    expect(dbHealthRes.body.data.status).toBe('connected');
    expect(typeof dbHealthRes.body.data.databaseName).toBe('string');
    expect(typeof dbHealthRes.body.data.latencyMs).toBe('number');
    expect(dbHealthRes.body.data.tableCounts).toEqual(
      expect.objectContaining({
        users: expect.any(Number),
        events: expect.any(Number),
        bookings: expect.any(Number),
        auditLogs: expect.any(Number),
      }),
    );
    expect(Array.isArray(dbHealthRes.body.data.migrations.history)).toBe(true);
    expect(JSON.stringify(dbHealthRes.body)).not.toMatch(/JWT_SECRET|postgresql:|password/i);

    const routesRes = await request(app)
      .get('/api/admin/api-routes')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(routesRes.status).toBe(200);
    expect(Array.isArray(routesRes.body.data.routes)).toBe(true);
    expect(
      routesRes.body.data.routes.some(
        (r: { method: string; path: string; adminOnly: boolean }) =>
          r.method === 'GET' && r.path === '/api/admin/database-health' && r.adminOnly === true,
      ),
    ).toBe(true);

    const metricsRes = await request(app)
      .get('/api/admin/api-metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.data.totalRequests).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(metricsRes.body.data.endpoints)).toBe(true);
    expect(Array.isArray(metricsRes.body.data.recentErrors)).toBe(true);
  });
});
