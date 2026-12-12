import { z } from 'zod';

export const analyticsQuerySchema = z.object({
  query: z.object({
    range: z.enum(['7d', '30d', '90d', 'all']).default('30d'),
  }),
});

export const adminUsersQuerySchema = z.object({
  query: z.object({
    q: z.string().trim().optional(),
    role: z.enum(['USER', 'ADMIN']).optional(),
    emailVerified: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export const adminUserIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
});

export const changeUserRoleSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
  body: z.object({
    role: z.enum(['USER', 'ADMIN']),
  }),
});

export const changeUserStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
  body: z.object({
    status: z.enum(['ACTIVE', 'SUSPENDED']),
  }),
});

export const auditLogsQuerySchema = z.object({
  query: z.object({
    q: z.string().trim().optional(),
    actionType: z.string().trim().optional(),
    targetEntity: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  }),
});

export type AnalyticsRange = z.infer<typeof analyticsQuerySchema>['query']['range'];
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>['query'];
export type AuditLogsQuery = z.infer<typeof auditLogsQuerySchema>['query'];
