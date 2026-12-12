import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { bookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  adminUserIdParamSchema,
  adminUsersQuerySchema,
  analyticsQuerySchema,
  auditLogsQuerySchema,
  changeUserRoleSchema,
  changeUserStatusSchema,
} from '../validators/admin.validator';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/dashboard', bookingController.dashboard);
router.get('/analytics', validate(analyticsQuerySchema), adminController.analytics);
router.get('/system-health', adminController.systemHealth);
router.get('/database-health', adminController.databaseHealth);
router.get('/api-routes', adminController.apiRoutes);
router.get('/api-metrics', adminController.apiMetrics);
router.get('/activity-logs', validate(auditLogsQuerySchema), adminController.activityLogs);

router.get('/users', validate(adminUsersQuerySchema), adminController.listUsers);
router.get('/users/:id', validate(adminUserIdParamSchema), adminController.getUser);
router.patch('/users/:id/role', validate(changeUserRoleSchema), adminController.changeUserRole);
router.patch(
  '/users/:id/status',
  validate(changeUserStatusSchema),
  adminController.changeUserStatus,
);

export default router;
