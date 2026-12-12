import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

router.get('/dashboard', authenticate, requireAdmin, bookingController.dashboard);

export default router;
