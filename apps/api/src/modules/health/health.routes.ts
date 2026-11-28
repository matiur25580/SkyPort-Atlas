import { Router } from 'express';
import mongoose from 'mongoose';

export const healthRouter = Router();
healthRouter.get('/', (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    success: connected,
    data: {
      status: connected ? 'ok' : 'degraded',
      service: 'skyport-api',
      timestamp: new Date().toISOString(),
      dependencies: { mongodb: connected ? 'connected' : 'disconnected' },
    },
  });
});
