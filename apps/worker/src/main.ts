import { ExpiryWorker } from './reservation-expiry/expiry-worker';
import { NotificationWorker } from './notifications/notification-worker';
import { prisma } from './database';
import { redis, pubRedis } from './redis';

async function bootstrap() {
  console.log('🚀 Bootstrapping FlashReserve Background Processing Worker Service...');

  const expiryWorker = new ExpiryWorker();
  const notificationWorker = new NotificationWorker();

  await expiryWorker.start();
  await notificationWorker.start();

  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}. Shutting down worker gracefully...`);
    expiryWorker.stop();
    await notificationWorker.stop();
    await redis.quit();
    await pubRedis.quit();
    await prisma.$disconnect();
    console.log('✅ Worker exited cleanly.');
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Fatal error starting worker:', err);
  process.exit(1);
});
