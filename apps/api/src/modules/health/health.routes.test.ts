import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
vi.mock('../../config/env.js', () => ({ env: { NODE_ENV: 'test', API_PORT: 4000, WEB_ORIGIN: 'http://localhost:5173', MONGODB_URI: 'mongodb://localhost:27017/skyport_test', REDIS_URL: 'redis://localhost:6379', LOG_LEVEL: 'silent' } }));
vi.mock('../../config/logger.js', () => ({ logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() } }));
import { app } from '../../app.js';
describe('API foundation', () => {
  it('exposes the versioned API descriptor', async () => {
    const response = await request(app).get('/api/v1');
    expect(response.status).toBe(200);
    expect(response.body.data.version).toBe('v1');
  });
  it('returns a consistent not-found response', async () => {
    const response = await request(app).get('/api/v1/unknown');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
