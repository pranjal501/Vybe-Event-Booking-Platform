import { Role, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  emailVerified: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const userRepository = {
  findByEmailWithPassword(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  findPublicByEmail(email: string): Promise<PublicUser | null> {
    return prisma.user.findUnique({
      where: { email },
      select: publicUserSelect,
    });
  },

  findPublicById(id: string): Promise<PublicUser | null> {
    return prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });
  },

  createUser(data: { name: string; email: string; passwordHash: string }): Promise<PublicUser> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: Role.USER,
        status: UserStatus.ACTIVE,
        emailVerified: false,
      },
      select: publicUserSelect,
    });
  },

  async getBookingStatsForUser(userId: string) {
    const now = new Date();
    const [totalBookings, ticketAggregate, upcomingBookings] = await Promise.all([
      prisma.booking.count({
        where: { userId, status: 'CONFIRMED' },
      }),
      prisma.booking.aggregate({
        where: { userId, status: 'CONFIRMED' },
        _sum: { tickets: true },
      }),
      prisma.booking.count({
        where: {
          userId,
          status: 'CONFIRMED',
          event: { eventDateTime: { gt: now } },
        },
      }),
    ]);

    return {
      totalBookings,
      totalTicketsBooked: ticketAggregate._sum.tickets ?? 0,
      upcomingBookings,
    };
  },
};
