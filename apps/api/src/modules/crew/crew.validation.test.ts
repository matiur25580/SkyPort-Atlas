import { describe, expect, it } from 'vitest';
import { createAssignmentSchema, createCrewMemberSchema } from './crew.validation.js';

describe('crew request validation', () => {
  it('requires an ordered duty window no longer than 24 hours', () => {
    const base = {
      operationId: '507f1f77bcf86cd799439011',
      crewMemberId: '507f1f77bcf86cd799439012',
      role: 'captain' as const,
      dutyStartAt: '2026-11-28T08:00:00.000Z',
      dutyEndAt: '2026-11-28T17:00:00.000Z',
    };
    expect(createAssignmentSchema.safeParse(base).success).toBe(true);
    expect(createAssignmentSchema.safeParse({ ...base, dutyEndAt: base.dutyStartAt }).success).toBe(false);
    expect(createAssignmentSchema.safeParse({ ...base, dutyEndAt: '2026-11-29T09:00:00.000Z' }).success).toBe(false);
  });

  it('validates crew profile and qualification metadata', () => {
    const valid = {
      employeeCode: 'PILOT-001',
      firstName: 'Asha',
      lastName: 'Rao',
      crewType: 'flight_deck',
      qualifications: [{ code: 'PILOT_LICENSE', issuedAt: '2024-01-01T00:00:00.000Z' }],
    };
    expect(createCrewMemberSchema.safeParse(valid).success).toBe(true);
    expect(createCrewMemberSchema.safeParse({ ...valid, employeeCode: 'x' }).success).toBe(false);
    expect(createCrewMemberSchema.safeParse({
      ...valid, qualifications: [{ code: 'PILOT_LICENSE', issuedAt: '2025-01-01', expiresAt: '2024-01-01' }],
    }).success).toBe(false);
    expect(createCrewMemberSchema.safeParse({
      ...valid, qualifications: [{ code: 'PILOT_LICENSE', issuedAt: '2024-01-01', verifiedAt: '2024-01-02' }],
    }).success).toBe(false);
  });
});
