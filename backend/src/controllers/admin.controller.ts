import { NextFunction, Request, Response } from 'express';
import { adminAnalyticsService } from '../services/adminAnalytics.service';
import { adminUserService } from '../services/adminUser.service';
import { auditLogService } from '../services/auditLog.service';
import { AppError } from '../utils/AppError';
import {
  AdminUsersQuery,
  AnalyticsRange,
  AuditLogsQuery,
} from '../validators/admin.validator';

export const adminController = {
  async analytics(req: Request, res: Response, next: NextFunction) {
    try {
      const range = (req.query.range as AnalyticsRange) || '30d';
      const data = await adminAnalyticsService.getAnalytics(range);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async systemHealth(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminAnalyticsService.getSystemHealth();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async databaseHealth(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminAnalyticsService.getDatabaseHealth();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async apiRoutes(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = adminAnalyticsService.getRegisteredApiRoutes();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async apiMetrics(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = adminAnalyticsService.getApiMetrics();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async activityLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await auditLogService.listLogs(req.query as unknown as AuditLogsQuery);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminUserService.listUsers(req.query as unknown as AdminUsersQuery);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getUser(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminUserService.getUserDetails(req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async changeUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      }
      const user = await adminUserService.changeUserRole(
        req.user.userId,
        req.params.id,
        req.body.role,
      );
      res.status(200).json({
        success: true,
        message: `User role updated to ${user.role}`,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  },

  async changeUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      }
      const user = await adminUserService.changeUserStatus(
        req.user.userId,
        req.params.id,
        req.body.status,
      );
      res.status(200).json({
        success: true,
        message: `User account ${user.status === 'SUSPENDED' ? 'suspended' : 'reactivated'}`,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  },
};
