import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: { paths: ['req.headers.authorization', 'password', 'token', 'refreshToken'], censor: '[REDACTED]' },
  base: { service: 'skyport-api', environment: env.NODE_ENV },
});
