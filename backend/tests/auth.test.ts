import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

describe('Authentication API (TDD)', () => {
  const validUser = {
    name: 'Aarav Mehta',
    email: 'aarav@vybe.test',
    password: 'VybeUser123!',
  };

  it('registers a new user and forces USER role even if ADMIN is requested', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.name).toBe(validUser.name);
    expect(res.body.data.user.role).toBe('USER');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const dbUser = await prisma.user.findUnique({ where: { email: validUser.email } });
    expect(dbUser).not.toBeNull();
    expect(dbUser?.role).toBe('USER');
    expect(dbUser?.passwordHash).not.toBe(validUser.password);
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, name: 'Duplicate User', email: 'AARAV@VYBE.TEST' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toMatch(/email/i);
  });

  it('rejects invalid email format with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Invalid Email',
      email: 'not-an-email',
      password: 'VybeUser123!',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects weak passwords with 400', async () => {
    const weakPasswords = ['short1', 'alllowercase123', 'ALLUPPERCASE123', 'NoNumbersHere'];

    for (const password of weakPasswords) {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Weak Pass',
        email: `weak-${password}@vybe.test`,
        password,
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    }
  });

  it('logs in an existing user with valid credentials and returns JWT', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects login with incorrect password or unknown email with 401', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const wrongPassRes = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword123',
    });
    expect(wrongPassRes.status).toBe(401);
    expect(wrongPassRes.body.success).toBe(false);

    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'missing@vybe.test',
      password: validUser.password,
    });
    expect(unknownEmailRes.status).toBe(401);
    expect(unknownEmailRes.body.success).toBe(false);
  });

  it('verifies JWT on GET /api/auth/me and returns profile with booking stats', async () => {
    const regRes = await request(app).post('/api/auth/register').send(validUser);
    const token = regRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.user.email).toBe(validUser.email);
    expect(meRes.body.data.user.passwordHash).toBeUndefined();
    expect(meRes.body.data.stats).toEqual({
      totalBookings: 0,
      totalTicketsBooked: 0,
      upcomingBookings: 0,
    });
  });

  it('blocks protected routes when JWT is missing, malformed, or tampered', async () => {
    const noAuth = await request(app).get('/api/auth/me');
    expect(noAuth.status).toBe(401);

    const badFormat = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Token abc');
    expect(badFormat.status).toBe(401);

    const tampered = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(tampered.status).toBe(401);
  });
});
