import http from 'http';
import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

let activeServer: http.Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`Received ${signal}; shutting down VYBE API cleanly...`);

  if (activeServer) {
    await new Promise<void>((resolve) => {
      activeServer?.close(() => resolve());
    });
  }
  await prisma.$disconnect();
  process.exit(0);
}

async function startServer() {
  try {
    await prisma.$connect();

    const server = http.createServer(app);
    activeServer = server;

    server.on('error', async (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        console.error(
          `Port ${env.PORT} is already in use (EADDRINUSE). If VYBE backend is already running on http://127.0.0.1:${env.PORT}, reuse that instance or free port ${env.PORT} before starting a second server.`,
        );
      } else {
        console.error('VYBE API server error:', error);
      }
      await prisma.$disconnect();
      process.exit(1);
    });

    server.listen(env.PORT, '0.0.0.0', () => {
      console.info(`VYBE API listening on http://127.0.0.1:${env.PORT} (${env.NODE_ENV})`);
    });

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start VYBE API server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
