import { describe, expect, it } from 'vitest';
import { createFlightOperationSchema, updateOperationDetailsSchema, updateOperationStatusSchema } from './flight-operation.validation.js';

describe('flight operation request validation', () => {
  it('requires a Mongo flight ID to create an operation', () => {
    expect(createFlightOperationSchema.safeParse({ flightId: 'not-an-id' }).success).toBe(false);
    expect(createFlightOperationSchema.safeParse({ flightId: '507f1f77bcf86cd799439011' }).success).toBe(true);
  });
  it('requires a reason for delayed and cancelled statuses', () => {
    expect(updateOperationStatusSchema.safeParse({ nextStatus: 'delayed' }).success).toBe(false);
    expect(updateOperationStatusSchema.safeParse({ nextStatus: 'cancelled', reason: 'Weather closure' }).success).toBe(true);
  });
  it('validates gate and terminal updates and rejects empty patches', () => {
    expect(updateOperationDetailsSchema.safeParse({}).success).toBe(false);
    expect(updateOperationDetailsSchema.safeParse({ gate: 'A12', terminal: 'T2' }).success).toBe(true);
    expect(updateOperationDetailsSchema.safeParse({ gate: 'A 12' }).success).toBe(false);
  });
});
