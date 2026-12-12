import { NextFunction, Request, Response } from 'express';
import { auditLogService } from '../services/auditLog.service';
import { bookingService } from '../services/booking.service';
import { AppError } from '../utils/AppError';
import { AdminBookingsQuery } from '../validators/booking.validator';

export const bookingController = {
  async book(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      }
      const result = await bookingService.bookTickets(
        req.user.userId,
        req.params.id,
        req.body.tickets,
      );
      res.status(201).json({
        success: true,
        message: 'Tickets booked successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await bookingService.addSeats(req.params.id, req.body.seats);
      if (req.user) {
        await auditLogService.record({
          adminUserId: req.user.userId,
          actionType: 'SEATS_ADDED',
          targetEntity: 'Event',
          targetEntityId: event.id,
          metadata: { seatsAdded: req.body.seats, totalSeats: event.totalSeats },
        });
      }
      res.status(200).json({
        success: true,
        message: 'Seats added successfully',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  },

  async myBookings(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      }
      const bookings = await bookingService.getMyBookings(req.user.userId);
      res.status(200).json({
        success: true,
        data: { bookings },
      });
    } catch (error) {
      next(error);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      }
      const result = await bookingService.cancelBooking(req.user.userId, req.params.id);
      res.status(200).json({
        success: true,
        message: 'Booking cancelled successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async listAll(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await bookingService.getAllBookings(
        req.query as unknown as AdminBookingsQuery,
      );
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async dashboard(_req: Request, res: Response, next: NextFunction) {
    try {
      const metrics = await bookingService.getAdminDashboard();
      res.status(200).json({
        success: true,
        data: metrics,
      });
    } catch (error) {
      next(error);
    }
  },
};
