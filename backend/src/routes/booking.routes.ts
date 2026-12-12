import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  adminBookingsQuerySchema,
  bookingIdParamSchema,
} from '../validators/booking.validator';

const router = Router();

router.get('/me', authenticate, bookingController.myBookings);
router.post(
  '/:id/cancel',
  authenticate,
  validate(bookingIdParamSchema),
  bookingController.cancel,
);
router.get(
  '/',
  authenticate,
  requireAdmin,
  validate(adminBookingsQuerySchema),
  bookingController.listAll,
);

export default router;
