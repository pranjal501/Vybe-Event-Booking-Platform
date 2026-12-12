import { NextFunction, Request, Response } from 'express';
import { auditLogService } from '../services/auditLog.service';
import { eventService } from '../services/event.service';
import { SearchEventsQuery } from '../validators/event.validator';

export const eventController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await eventService.createEvent(req.body);
      if (req.user) {
        await auditLogService.record({
          adminUserId: req.user.userId,
          actionType: 'EVENT_CREATED',
          targetEntity: 'Event',
          targetEntityId: event.id,
          metadata: { eventCode: event.eventCode, name: event.name },
        });
      }
      res.status(201).json({
        success: true,
        message: 'Event created successfully',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await eventService.listEvents(req.query as unknown as SearchEventsQuery);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await eventService.getEventById(req.params.id);
      res.status(200).json({
        success: true,
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await eventService.updateEvent(req.params.id, req.body);
      if (req.user) {
        await auditLogService.record({
          adminUserId: req.user.userId,
          actionType: 'EVENT_UPDATED',
          targetEntity: 'Event',
          targetEntityId: event.id,
          metadata: { eventCode: event.eventCode, name: event.name },
        });
      }
      res.status(200).json({
        success: true,
        message: 'Event updated successfully',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await eventService.deleteEvent(req.params.id);
      if (req.user) {
        await auditLogService.record({
          adminUserId: req.user.userId,
          actionType: 'EVENT_DELETED',
          targetEntity: 'Event',
          targetEntityId: req.params.id,
        });
      }
      res.status(200).json({
        success: true,
        message: 'Event deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};
