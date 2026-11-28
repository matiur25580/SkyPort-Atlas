import { describe, expect, it } from 'vitest';
import { notificationListQuerySchema } from './notification.validation.js';

describe('notification list validation', () => {
  it('defaults to the latest page and includes read notifications', () => {
    expect(notificationListQuerySchema.parse({})).toEqual({ unreadOnly: false, page: 1, limit: 25 });
  });
  it('parses unread-only and bounded pagination', () => {
    expect(notificationListQuerySchema.parse({ unreadOnly: 'true', page: '2', limit: '50' })).toEqual({ unreadOnly: true, page: 2, limit: 50 });
  });
  it('rejects unbounded page sizes and unknown query fields', () => {
    expect(notificationListQuerySchema.safeParse({ limit: '500' }).success).toBe(false);
    expect(notificationListQuerySchema.safeParse({ debug: 'true' }).success).toBe(false);
  });
});
