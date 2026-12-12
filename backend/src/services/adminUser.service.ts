import { Prisma, Role, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { serializeBooking } from '../repositories/booking.repository';
import { publicUserSelect } from '../repositories/user.repository';
import { AppError } from '../utils/AppError';
import { AdminUsersQuery } from '../validators/admin.validator';
import { auditLogService } from './auditLog.service';

export const adminUserService = {
  async listUsers(query: AdminUsersQuery) {
    const where: Prisma.UserWhereInput = {};

    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    if (query.role) {
      where.role = query.role;
    }

    if (query.emailVerified !== undefined) {
      where.emailVerified = query.emailVerified;
    }

    if (query.status) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          ...publicUserSelect,
          _count: {
            select: { bookings: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users: users.map(({ _count, ...user }) => ({
        ...user,
        totalBookings: _count.bookings,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getUserDetails(userId: string) {
    const [user, bookings] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          ...publicUserSelect,
          _count: { select: { bookings: true } },
        },
      }),
      prisma.booking.findMany({
        where: { userId },
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
      }),
    ]);

    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    const { _count, ...publicUser } = user;
    return {
      user: {
        ...publicUser,
        totalBookings: _count.bookings,
      },
      bookings: bookings.map(serializeBooking),
    };
  },

  async changeUserRole(actingAdminId: string, targetUserId: string, nextRole: Role) {
    if (actingAdminId === targetUserId && nextRole !== Role.ADMIN) {
      throw new AppError(
        400,
        'Administrators cannot demote their own account',
        'CANNOT_DEMOTE_SELF',
      );
    }

    return prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: targetUserId },
        select: publicUserSelect,
      });
      if (!target) {
        throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
      }

      if (target.role === Role.ADMIN && nextRole !== Role.ADMIN) {
        const activeAdmins = await tx.user.count({
          where: { role: Role.ADMIN, status: UserStatus.ACTIVE },
        });
        if (activeAdmins <= 1) {
          throw new AppError(
            400,
            'Cannot demote the last active administrator',
            'LAST_ADMIN_PROTECTED',
          );
        }
      }

      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { role: nextRole },
        select: publicUserSelect,
      });

      await auditLogService.record(
        {
          adminUserId: actingAdminId,
          actionType: 'USER_ROLE_CHANGED',
          targetEntity: 'User',
          targetEntityId: targetUserId,
          metadata: { previousRole: target.role, newRole: nextRole },
        },
        tx,
      );

      return updated;
    });
  },

  async changeUserStatus(actingAdminId: string, targetUserId: string, nextStatus: UserStatus) {
    if (actingAdminId === targetUserId && nextStatus === UserStatus.SUSPENDED) {
      throw new AppError(
        400,
        'Administrators cannot suspend their own account',
        'CANNOT_SUSPEND_SELF',
      );
    }

    return prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: targetUserId },
        select: publicUserSelect,
      });
      if (!target) {
        throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
      }

      if (target.role === Role.ADMIN && nextStatus === UserStatus.SUSPENDED) {
        const activeAdmins = await tx.user.count({
          where: { role: Role.ADMIN, status: UserStatus.ACTIVE },
        });
        if (activeAdmins <= 1) {
          throw new AppError(
            400,
            'Cannot suspend the last active administrator',
            'LAST_ADMIN_PROTECTED',
          );
        }
      }

      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { status: nextStatus },
        select: publicUserSelect,
      });

      await auditLogService.record(
        {
          adminUserId: actingAdminId,
          actionType: nextStatus === UserStatus.SUSPENDED ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
          targetEntity: 'User',
          targetEntityId: targetUserId,
          metadata: { previousStatus: target.status, newStatus: nextStatus },
        },
        tx,
      );

      return updated;
    });
  },
};
