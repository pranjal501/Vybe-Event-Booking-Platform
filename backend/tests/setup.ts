import { afterAll, beforeAll, beforeEach } from 'vitest';
import { prisma } from '../src/config/prisma';

beforeAll(async () => {
  await prisma.$connect();
});

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "audit_logs", "email_verification_tokens", "bookings", "events", "users" RESTART IDENTITY CASCADE;',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});
