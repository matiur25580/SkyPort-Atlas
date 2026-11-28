import { describe, expect, it } from 'vitest';
import { isAllowedDisruptionTransition } from './irops.service.js';

describe('disruption lifecycle rules', () => {
  it('allows an open case to move into investigation or recovery', () => {
    expect(isAllowedDisruptionTransition('open', 'investigating')).toBe(true);
    expect(isAllowedDisruptionTransition('open', 'recovery_in_progress')).toBe(true);
  });
  it('requires explicit recovery progression before terminal closure paths are exhausted', () => {
    expect(isAllowedDisruptionTransition('investigating', 'recovery_in_progress')).toBe(true);
    expect(isAllowedDisruptionTransition('recovery_in_progress', 'resolved')).toBe(true);
    expect(isAllowedDisruptionTransition('resolved', 'closed')).toBe(true);
  });
  it('does not reopen closed cases or skip backwards from open', () => {
    expect(isAllowedDisruptionTransition('closed', 'investigating')).toBe(false);
    expect(isAllowedDisruptionTransition('open', 'closed')).toBe(true);
    expect(isAllowedDisruptionTransition('open', 'unknown')).toBe(false);
  });
});
