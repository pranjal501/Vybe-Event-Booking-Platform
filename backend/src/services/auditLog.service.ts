import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuditLogsQuery } from '../validators/admin.validator';

export interface RecordAuditParams {
  adminUserId: string;
  actionType: string;
  targetEntity: string;
  targetEntityId: string;
  metadata?: Prisma.InputJsonValue;
}

export const auditLogService = {
  async record(params: RecordAuditParams, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma;
    return client.auditLog.create({
      data: {
        adminUserId: params.adminUserId,
        actionType: params.actionType,
        targetEntity: params.targetEntity,
        targetEntityId: params.targetEntityId,
        ...(params.metadata !== undefined ? { metadata: params.metadata } : {}),
      },
    });
  },

  async listLogs(query: AuditLogsQuery) {
    const where: Prisma.AuditLogWhereInput = {};

    if (query.actionType) {
      where.actionType = query.actionType;
    }

    if (query.targetEntity) {
      where.targetEntity = query.targetEntity;
    }

    if (query.q) {
      where.OR = [
        { actionType: { contains: query.q, mode: 'insensitive' } },
        { targetEntity: { contains: query.q, mode: 'insensitive' } },
        { targetEntityId: { contains: query.q, mode: 'insensitive' } },
        { adminUser: { name: { contains: query.q, mode: 'insensitive' } } },
        { adminUser: { email: { contains: query.q, mode: 'insensitive' } } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          adminUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },
};
