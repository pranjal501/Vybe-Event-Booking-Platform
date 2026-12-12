import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
});

export function createResendVerificationRateLimiter(maxRequests?: number) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: maxRequests ?? (env.NODE_ENV === 'test' ? 200 : 5),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many verification email requests. Please wait before trying again.',
      },
    },
  });
}

export const resendVerificationRateLimiter = createResendVerificationRateLimiter();
