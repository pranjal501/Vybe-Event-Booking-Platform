import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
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

export default router;
