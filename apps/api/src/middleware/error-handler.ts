import type { ErrorRequestHandler } from 'express';
import { logger } from '../config/logger.js';
export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  void next;
  logger.error({ err: error }, 'Unhandled request error');
  response.status(500).json({ success: false, error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred.' } });
};
