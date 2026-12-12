import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/jwt';

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication token is required', 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'Authentication token is required', 'UNAUTHORIZED'));
  }

  try {
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, status: true, emailVerified: true },
    });

    if (!user) {
      return next(new AppError(401, 'User account no longer exists', 'UNAUTHORIZED'));
    }

    if (user.status === 'SUSPENDED') {
      return next(
        new AppError(
          403,
          'Your account has been suspended. Contact an administrator for assistance.',
          'ACCOUNT_SUSPENDED',
        ),
      );
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    };
    next();
  } catch {
    return next(new AppError(401, 'Invalid or expired authentication token', 'UNAUTHORIZED'));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new AppError(403, 'Administrator access required', 'FORBIDDEN'));
  }

  next();
}

export function requireVerifiedEmail(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  }

  if (!req.user.emailVerified) {
    return next(
      new AppError(
        403,
        'Please verify your email address before booking tickets.',
        'EMAIL_NOT_VERIFIED',
      ),
    );
  }

  next();
}
