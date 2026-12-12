import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function startServer() {
  try {
    await prisma.$connect();
    const server = app.listen(env.PORT, () => {
      console.info(`VYBE API listening on http://127.0.0.1:${env.PORT} (${env.NODE_ENV})`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start VYBE API server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
