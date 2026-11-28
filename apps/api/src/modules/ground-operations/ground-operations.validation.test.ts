import { describe, expect, it } from 'vitest';
import { createGroundTaskSchema, createTurnaroundSchema, updateGroundTaskStatusSchema } from './ground-operations.validation.js';

describe('turnaround validation', () => {
  it('requires a valid operation and an ordered planned window', () => {
    const valid = {
      operationId: '507f1f77bcf86cd799439011',
      plannedStartAt: '2026-11-28T08:00:00.000Z',
      plannedEndAt: '2026-11-28T12:00:00.000Z',
      stand: 'B12',
    };
    expect(createTurnaroundSchema.safeParse(valid).success).toBe(true);
    expect(createTurnaroundSchema.safeParse({ ...valid, plannedEndAt: valid.plannedStartAt }).success).toBe(false);
    expect(createTurnaroundSchema.safeParse({ ...valid, organizationId: '507f1f77bcf86cd799439012' }).success).toBe(false);
  });
});

describe('ground task validation', () => {
  it('accepts a typed task and rejects unsupported categories or fields', () => {
    const valid = { category: 'cleaning', title: 'Cabin cleaning', priority: 'high', assignedTeam: 'Turnaround Team A' };
    expect(createGroundTaskSchema.safeParse(valid).success).toBe(true);
    expect(createGroundTaskSchema.safeParse({ ...valid, category: 'flight_control' }).success).toBe(false);
    expect(createGroundTaskSchema.safeParse({ ...valid, organizationId: '507f1f77bcf86cd799439012' }).success).toBe(false);
  });
  it('requires a reason when a task is blocked', () => {
    expect(updateGroundTaskStatusSchema.safeParse({ status: 'blocked' }).success).toBe(false);
    expect(updateGroundTaskStatusSchema.safeParse({ status: 'blocked', blockedReason: 'Equipment unavailable' }).success).toBe(true);
  });
});
