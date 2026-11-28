import { describe, expect, it } from 'vitest';
import { createFlightOperationSchema, operationListQuerySchema, updateOperationDetailsSchema, updateOperationStatusSchema } from './flight-operation.validation.js';

describe('flight operation request validation', () => {
  it('requires a Mongo flight ID to create an operation', () => {
    expect(createFlightOperationSchema.safeParse({ flightId: 'not-an-id' }).success).toBe(false);
    expect(createFlightOperationSchema.safeParse({ flightId: '507f1f77bcf86cd799439011' }).success).toBe(true);
  });
  it('requires a reason for delayed and cancelled statuses', () => {
    expect(updateOperationStatusSchema.safeParse({ nextStatus: 'delayed' }).success).toBe(false);
    expect(updateOperationStatusSchema.safeParse({ nextStatus: 'cancelled', reason: 'Weather closure' }).success).toBe(true);
  });
  it('validates flight-number search input', () => {\n    expect(operationListQuerySchema.safeParse({ search: 'BA117' }).success).toBe(true);\n    expect(operationListQuerySchema.safeParse({ search: 'BA.*' }).success).toBe(false);\n  });\n  it('validates gate and terminal updates and rejects empty patches', () => {
    expect(updateOperationDetailsSchema.safeParse({}).success).toBe(false);
    expect(updateOperationDetailsSchema.safeParse({ gate: 'A12', terminal: 'T2' }).success).toBe(true);
    expect(updateOperationDetailsSchema.safeParse({ gate: 'A 12' }).success).toBe(false);\n    expect(updateOperationDetailsSchema.safeParse({ estimatedDepartureAt: '2026-12-01T10:00:00Z', estimatedArrivalAt: '2026-12-01T09:00:00Z' }).success).toBe(false);
  });
});
