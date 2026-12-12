import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { eventController } from '../controllers/event.controller';
import { authenticate, requireAdmin, requireVerifiedEmail } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { addSeatsSchema, bookTicketsSchema } from '../validators/booking.validator';
import {
  createEventSchema,
  eventIdParamSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.validator';

const router = Router();

router.get('/', validate(searchEventsSchema), eventController.list);
router.get('/search', validate(searchEventsSchema), eventController.list);
router.get('/:id', validate(eventIdParamSchema), eventController.getById);

router.post('/', authenticate, requireAdmin, validate(createEventSchema), eventController.create);
router.put('/:id', authenticate, requireAdmin, validate(updateEventSchema), eventController.update);
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validate(eventIdParamSchema),
  eventController.remove,
);

router.post(
  '/:id/book',
  authenticate,
  requireVerifiedEmail,
  validate(bookTicketsSchema),
  bookingController.book,
);
router.post(
  '/:id/add-seats',
  authenticate,
  requireAdmin,
  validate(addSeatsSchema),
  bookingController.addSeats,
);

export default router;
