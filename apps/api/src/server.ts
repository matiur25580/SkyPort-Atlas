import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

async function start(): Promise<void> {
  await connectDatabase();
  const server = app.listen(env.API_PORT, () => logger.info({ port: env.API_PORT }, 'SkyPort Atlas API listening'));
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutdown requested');
    server.close(async (error) => {
      if (error) { logger.error({ err: error }, 'HTTP server shutdown failed'); process.exitCode = 1; }
      await disconnectDatabase();
      process.exit();
    });
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}
start().catch((error: unknown) => {
  logger.fatal({ err: error }, 'API startup failed');
  process.exit(1);
});
