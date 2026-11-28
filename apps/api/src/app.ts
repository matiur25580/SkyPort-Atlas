import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { healthRouter } from './modules/health/health.routes.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((request, response, next) => {
  const requestId = request.header('x-request-id') ?? randomUUID();
  response.setHeader('x-request-id', requestId);
  logger.info({ requestId, method: request.method, path: request.path }, 'HTTP request');
  next();
});
app.get('/api/v1', (_request, response) => response.json({ success: true, data: { name: 'SkyPort Atlas API', version: 'v1' } }));
app.use('/api/v1/health', healthRouter);
app.use(notFoundHandler);
app.use(errorHandler);
