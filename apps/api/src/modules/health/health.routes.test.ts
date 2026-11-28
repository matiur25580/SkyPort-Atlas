import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
vi.mock('../../config/env.js', () => ({ env: { NODE_ENV: 'test', API_PORT: 4000, WEB_ORIGIN: 'http://localhost:5173', MONGODB_URI: 'mongodb://localhost:27017/skyport_test', REDIS_URL: 'redis://localhost:6379', LOG_LEVEL: 'silent' } }));
vi.mock('../../config/logger.js', () => ({ logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() } }));
import { app } from '../../app.js';

describe('GET /api/v1/health', () => {
  it('reports degraded when MongoDB is disconnected', async () => {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(0);
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(503);
    expect(response.body.data.dependencies.mongodb).toBe('disconnected');
  });
});
