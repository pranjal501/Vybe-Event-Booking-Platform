import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { emailVerificationService } from '../services/emailVerification.service';
import { AppError } from '../utils/AppError';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      res.status(201).json({
        success: true,
        message: 'Account created. Please verify your email address.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body);
      res.status(200).json({
        success: true,
        message: 'Signed in successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      }
      const profile = await authService.getCurrentProfile(req.user.userId);
      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  },

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await emailVerificationService.verifyEmail(req.body.token);
      res.status(200).json({
        success: true,
        message: result.alreadyVerified
          ? 'Email address is already verified'
          : 'Email verified successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async resendVerification(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await emailVerificationService.resendVerification(req.body.email);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};
