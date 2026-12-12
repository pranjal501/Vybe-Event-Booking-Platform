import { Prisma } from '@prisma/client';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { errorHandler } from '../src/middleware/error.middleware';

describe('API Root, Health & Database Availability Errors (TDD)', () => {
  it('returns API welcome metadata on GET /', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('VYBE API');
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.version).toBeTypeOf('string');
    expect(res.body.data.healthEndpoint).toBe('/api/health');
    expect(res.body.data.databaseHealthEndpoint).toBe('/api/health/database');
  });

  it('returns 200, uptime, and connected status from GET /api/health', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
    expect(res.body.data.uptimeSeconds).toBeTypeOf('number');
    expect(res.body.data.timestamp).toBeTypeOf('string');
  });

  it('returns database connectivity status on GET /api/health/database without leaking secrets', async () => {
    const res = await request(app).get('/api/health/database');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('connected');
    expect(res.body.data.latencyMs).toBeTypeOf('number');
    expect(JSON.stringify(res.body)).not.toMatch(/postgresql:|password|postgres@/i);
  });

  it('returns 404 NOT_FOUND for unknown endpoints', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('maps PrismaClientInitializationError to 503 DATABASE_UNAVAILABLE', async () => {
    const testApp = express();
    testApp.get('/boom-db', (_req, _res, next) => {
      next(
        new Prisma.PrismaClientInitializationError(
          "Can't reach database server at 127.0.0.1:5432",
          '5.22.0',
          'P1001',
        ),
      );
    });
    testApp.use(errorHandler);

    const res = await request(testApp).get('/boom-db');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('DATABASE_UNAVAILABLE');
  });

  it('allows configured CORS origin and rejects disallowed origin with 403 CORS_FORBIDDEN', async () => {
    const okRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(okRes.status).toBe(200);
    expect(okRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const badRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(badRes.status).toBe(403);
    expect(badRes.body.error.code).toBe('CORS_FORBIDDEN');
  });
});
