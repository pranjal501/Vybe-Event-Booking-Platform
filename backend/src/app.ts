import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import adminRoutes from './routes/admin.routes';
import authRoutes from './routes/auth.routes';
import bookingRoutes from './routes/booking.routes';
import eventRoutes from './routes/event.routes';
import healthRoutes from './routes/health.routes';
import { recordApiRequest } from './utils/apiMetricsStore';
import { AppError } from './utils/AppError';

const app = express();

const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        (env.NODE_ENV === 'development' && isLocalDevOrigin(origin))
      ) {
        return callback(null, true);
      }
      return callback(new AppError(403, 'Origin not allowed by CORS', 'CORS_FORBIDDEN'));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  const start = performance.now();
  res.on('finish', () => {
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    recordApiRequest(req.method, req.originalUrl, res.statusCode, durationMs);
  });
  next();
});

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      name: 'VYBE API',
      tagline: 'Discover. Experience. Remember.',
      status: 'ok',
      version: '1.0.0',
      healthEndpoint: '/api/health',
      databaseHealthEndpoint: '/api/health/database',
    },
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
