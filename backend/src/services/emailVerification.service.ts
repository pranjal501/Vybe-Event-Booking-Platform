import crypto from 'node:crypto';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { EmailDeliveryResult, emailService } from '../email/email.service';
import { userRepository } from '../repositories/user.repository';
import { AppError } from '../utils/AppError';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export const emailVerificationService = {
  async issueAndSendVerification(user: {
    id: string;
    name: string;
    email: string;
  }): Promise<EmailDeliveryResult> {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    const baseFrontend = env.FRONTEND_URL.replace(/\/+$/, '');
    const verificationUrl = `${baseFrontend}/verify-email?token=${encodeURIComponent(rawToken)}`;

    return emailService.sendVerificationEmail({
      to: user.email,
      name: user.name,
      verificationUrl,
    });
  },

  async verifyEmail(rawToken: string) {
    const tokenHash = hashToken(rawToken.trim());
    const tokenRecord = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!tokenRecord) {
      throw new AppError(400, 'Invalid verification link', 'INVALID_VERIFICATION_TOKEN');
    }

    if (tokenRecord.usedAt) {
      throw new AppError(
        400,
        'This verification link has already been used',
        'TOKEN_ALREADY_USED',
      );
    }

    if (tokenRecord.expiresAt.getTime() <= Date.now()) {
      throw new AppError(
        400,
        'This verification link has expired. Please request a new one.',
        'TOKEN_EXPIRED',
      );
    }

    if (tokenRecord.user.emailVerified) {
      await prisma.emailVerificationToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      });

      const user = await userRepository.findPublicById(tokenRecord.userId);
      return { user, alreadyVerified: true };
    }

    const now = new Date();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: tokenRecord.userId },
        data: {
          emailVerified: true,
          emailVerifiedAt: now,
        },
      }),
      prisma.emailVerificationToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: now },
      }),
    ]);

    const user = await userRepository.findPublicById(tokenRecord.userId);
    return { user, alreadyVerified: false };
  },

  async resendVerification(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await userRepository.findPublicByEmail(normalizedEmail);

    const genericMessage =
      'If an unverified account exists for that email, a verification link has been sent.';

    if (!user || user.emailVerified || user.status === 'SUSPENDED') {
      return {
        message: genericMessage,
        emailDelivered: false,
      };
    }

    const delivery = await this.issueAndSendVerification({
      id: user.id,
      name: user.name,
      email: user.email,
    });

    return {
      message: genericMessage,
      emailDelivered: delivery.delivered,
      provider: delivery.provider,
      previewUrl: delivery.previewUrl,
      ...(delivery.error && env.NODE_ENV !== 'production' ? { error: delivery.error } : {}),
    };
  },
};
