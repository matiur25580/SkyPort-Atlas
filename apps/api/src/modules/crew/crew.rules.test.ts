import { describe, expect, it } from 'vitest';
import { hasCurrentQualification, hasDutyOverlap, requiredQualification } from './crew.rules.js';

describe('crew qualification rules', () => {
  it('requires a pilot licence for flight-deck roles', () => {
    expect(requiredQualification('captain')).toBe('PILOT_LICENSE');
    expect(requiredQualification('first_officer')).toBe('PILOT_LICENSE');
  });
  it('requires cabin safety qualification for cabin crew', () => {
    expect(requiredQualification('cabin_crew')).toBe('CABIN_SAFETY');
  });
  it('rejects expired qualifications', () => {
    expect(hasCurrentQualification([{ code: 'PILOT_LICENSE', expiresAt: new Date('2025-01-01') }], 'PILOT_LICENSE', new Date('2026-01-01'))).toBe(false);
  });
  it('accepts current or non-expiring qualifications', () => {
    expect(hasCurrentQualification([{ code: 'PILOT_LICENSE', expiresAt: new Date('2027-01-01') }], 'PILOT_LICENSE', new Date('2026-01-01'))).toBe(true);
    expect(hasCurrentQualification([{ code: 'CABIN_SAFETY' }], 'CABIN_SAFETY', new Date('2026-01-01'))).toBe(true);
  });
});

describe('crew duty overlap rules', () => {
  const existing = [{ dutyStartAt: new Date('2026-11-28T08:00:00Z'), dutyEndAt: new Date('2026-11-28T16:00:00Z') }];
  it('detects overlapping duties', () => {
    expect(hasDutyOverlap(existing, new Date('2026-11-28T15:00:00Z'), new Date('2026-11-28T18:00:00Z'))).toBe(true);
  });
  it('allows non-overlapping duties', () => {
    expect(hasDutyOverlap(existing, new Date('2026-11-28T16:00:00Z'), new Date('2026-11-28T20:00:00Z'))).toBe(false);
  });
});
