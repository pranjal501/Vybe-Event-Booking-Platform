import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { comparePassword, hashPassword } from '../utils/password';
import { LoginInput, RegisterInput } from '../validators/auth.validator';
import { emailVerificationService } from './emailVerification.service';

export const authService = {
  async register(input: RegisterInput) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await userRepository.findPublicByEmail(normalizedEmail);

    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.createUser({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const delivery = await emailVerificationService.issueAndSendVerification({
      id: user.id,
      name: user.name,
      email: user.email,
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user,
      token,
      emailVerification: {
        required: true,
        emailDelivered: delivery.delivered,
        provider: delivery.provider,
        previewUrl: delivery.previewUrl,
        ...(delivery.error && env.NODE_ENV !== 'production' ? { error: delivery.error } : {}),
      },
    };
  },

  async login(input: LoginInput) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const userRecord = await userRepository.findByEmailWithPassword(normalizedEmail);

    if (!userRecord) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const validPassword = await comparePassword(input.password, userRecord.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (userRecord.status === 'SUSPENDED') {
      throw new AppError(
        403,
        'Your account has been suspended. Contact an administrator for assistance.',
        'ACCOUNT_SUSPENDED',
      );
    }

    const token = signToken({
      userId: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
    });

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      status: userRecord.status,
      emailVerified: userRecord.emailVerified,
      emailVerifiedAt: userRecord.emailVerifiedAt,
      createdAt: userRecord.createdAt,
      updatedAt: userRecord.updatedAt,
    };

    return { user, token };
  },

  async getCurrentProfile(userId: string) {
    const [user, stats] = await Promise.all([
      userRepository.findPublicById(userId),
      userRepository.getBookingStatsForUser(userId),
    ]);

    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    return { user, stats };
  },
};
