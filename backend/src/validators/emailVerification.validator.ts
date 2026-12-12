import { z } from 'zod';

export const verifyEmailSchema = z.object({
  body: z.object({
    token: z
      .string({ required_error: 'Verification token is required' })
      .trim()
      .min(10, 'Invalid verification token format'),
  }),
});

export const resendVerificationSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email address is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
  }),
});
