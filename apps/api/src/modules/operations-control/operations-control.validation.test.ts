import { describe, expect, it } from 'vitest';
import { operationsOverviewQuerySchema } from './operations-control.validation.js';

describe('operations overview query validation', () => {
  it('defaults to a 24-hour planning window', () => {
    expect(operationsOverviewQuerySchema.parse({})).toEqual({ windowHours: 24 });
  });
  it('accepts a bounded integer window', () => {
    expect(operationsOverviewQuerySchema.parse({ windowHours: '48' })).toEqual({ windowHours: 48 });
  });
  it('rejects windows outside one to 72 hours', () => {
    expect(operationsOverviewQuerySchema.safeParse({ windowHours: 0 }).success).toBe(false);
    expect(operationsOverviewQuerySchema.safeParse({ windowHours: 73 }).success).toBe(false);
    expect(operationsOverviewQuerySchema.safeParse({ windowHours: '1.5' }).success).toBe(false);
  });
});
