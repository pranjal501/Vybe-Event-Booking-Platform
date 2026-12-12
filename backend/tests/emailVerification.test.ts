import crypto from 'node:crypto';
import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import * as emailServiceModule from '../src/email/email.service';
import { createResendVerificationRateLimiter } from '../src/middleware/rateLimit.middleware';
import { hashPassword } from '../src/utils/password';

describe('Email Verification System (TDD)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  function sha256(raw: string) {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  it('registers an unverified user, hashes verification token via SHA-256, and verifies via POST /api/auth/verify-email', async () => {
    let capturedVerificationUrl = '';
    const sendSpy = vi
      .spyOn(emailServiceModule.emailService, 'sendVerificationEmail')
      .mockImplementation(async ({ verificationUrl }) => {
        capturedVerificationUrl = verificationUrl;
        return { delivered: true, provider: 'smtp', previewUrl: null };
      });

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Meera Nair',
      email: 'meera@vybe.test',
      password: 'VybeUser123!',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.emailVerified).toBe(false);
    expect(regRes.body.data.emailVerification.required).toBe(true);
    expect(regRes.body.data.emailVerification.emailDelivered).toBe(true);
    expect(sendSpy).toHaveBeenCalledTimes(1);

    const urlObj = new URL(capturedVerificationUrl);
    const rawToken = urlObj.searchParams.get('token')!;
    expect(rawToken).toBeTruthy();
    expect(rawToken.length).toBeGreaterThanOrEqual(32);

    const storedTokens = await prisma.emailVerificationToken.findMany({
      where: { userId: regRes.body.data.user.id },
    });
    expect(storedTokens).toHaveLength(1);
    expect(storedTokens[0].tokenHash).not.toBe(rawToken);
    expect(storedTokens[0].tokenHash).toBe(sha256(rawToken));
    expect(storedTokens[0].usedAt).toBeNull();

    // Verify email using raw token
    const verifyRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: rawToken });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.data.user.emailVerified).toBe(true);
    expect(verifyRes.body.data.user.emailVerifiedAt).toBeTruthy();

    // Reused token rejected
    const reuseRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: rawToken });
    expect(reuseRes.status).toBe(400);
    expect(reuseRes.body.error.message).toMatch(/used/i);
  });

  it('rejects invalid and expired verification tokens', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Expired User',
        email: 'expired@vybe.test',
        passwordHash: await hashPassword('Password123!'),
        emailVerified: false,
      },
    });

    const rawExpired = 'expired-token-sample-1234567890abcdef';
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(rawExpired),
        expiresAt: new Date(Date.now() - 60_000),
      },
    });

    const invalidRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: 'non-existent-token-value-123456' });
    expect(invalidRes.status).toBe(400);

    const expiredRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: rawExpired });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.body.error.message).toMatch(/expired/i);
  });

  it('handles already-verified accounts gracefully when an unused token is submitted', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Verified User',
        email: 'verified@vybe.test',
        passwordHash: await hashPassword('Password123!'),
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    const rawToken = 'unused-token-already-verified-123456';
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    const res = await request(app).post('/api/auth/verify-email').send({ token: rawToken });
    expect(res.status).toBe(200);
    expect(res.body.data.alreadyVerified).toBe(true);
  });

  it('resends verification email, invalidates old unused tokens, and returns generic response for unknown emails', async () => {
    vi.spyOn(emailServiceModule.emailService, 'sendVerificationEmail').mockResolvedValue({
      delivered: true,
      provider: 'smtp',
      previewUrl: null,
    });

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Resend User',
      email: 'resend@vybe.test',
      password: 'Password123!',
    });
    const userId = regRes.body.data.user.id;

    const firstToken = await prisma.emailVerificationToken.findFirst({ where: { userId } });
    expect(firstToken?.usedAt).toBeNull();

    const resendRes = await request(app)
      .post('/api/auth/resend-verification')
      .send({ email: 'resend@vybe.test' });
    expect(resendRes.status).toBe(200);

    const tokensAfter = await prisma.emailVerificationToken.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    expect(tokensAfter).toHaveLength(2);
    expect(tokensAfter[0].usedAt).not.toBeNull();
    expect(tokensAfter[1].usedAt).toBeNull();

    // Unknown email gets identical generic 200 without enumeration leak
    const unknownRes = await request(app)
      .post('/api/auth/resend-verification')
      .send({ email: 'doesnotexist@vybe.test' });
    expect(unknownRes.status).toBe(200);
    expect(unknownRes.body.message).toBe(resendRes.body.message);
  });

  it('handles SMTP delivery failure transparently without faking email delivery', async () => {
    vi.spyOn(emailServiceModule.emailService, 'sendVerificationEmail').mockResolvedValue({
      delivered: false,
      provider: 'smtp',
      previewUrl: null,
      error: 'SMTP connection refused',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'No SMTP User',
      email: 'nosmtp@vybe.test',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.emailVerification.emailDelivered).toBe(false);
    expect(res.body.data.emailVerification.error).toMatch(/SMTP/i);
  });

  it('blocks unverified users from booking tickets while allowing login', async () => {
    vi.spyOn(emailServiceModule.emailService, 'sendVerificationEmail').mockResolvedValue({
      delivered: false,
      provider: 'unconfigured',
      previewUrl: null,
      error: 'SMTP not configured',
    });

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Unverified Buyer',
      email: 'unverified@vybe.test',
      password: 'Password123!',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'unverified@vybe.test',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.emailVerified).toBe(false);

    const event = await prisma.event.create({
      data: {
        eventCode: 'VERIFY-GATE-1',
        name: 'Verified Only Showcase',
        venue: 'VYBE Hall',
        category: 'Music',
        description: 'Requires verified account to book.',
        eventDateTime: new Date(Date.now() + 72 * 3600_000),
        ticketPrice: '50.00',
        totalSeats: 20,
        availableSeats: 20,
        imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
      },
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${regRes.body.data.token}`)
      .send({ tickets: 1 });

    expect(bookRes.status).toBe(403);
    expect(bookRes.body.error.code).toBe('EMAIL_NOT_VERIFIED');

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.availableSeats).toBe(20);
  });

  it('enforces rate limiting on resend verification requests', async () => {
    const rateLimitedApp = express();
    rateLimitedApp.post('/resend', createResendVerificationRateLimiter(2), (_req, res) => {
      res.status(200).json({ success: true });
    });

    expect((await request(rateLimitedApp).post('/resend')).status).toBe(200);
    expect((await request(rateLimitedApp).post('/resend')).status).toBe(200);
    const blocked = await request(rateLimitedApp).post('/resend');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
