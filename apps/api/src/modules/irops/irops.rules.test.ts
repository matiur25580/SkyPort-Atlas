import { describe, expect, it } from 'vitest';
import { isAllowedDisruptionTransition } from './irops.service.js';

describe('disruption lifecycle rules', () => {
  it('allows open cases to enter investigation or recovery', () => {
    expect(isAllowedDisruptionTransition('open', 'investigating')).toBe(true);
    expect(isAllowedDisruptionTransition('open', 'recovery_in_progress')).toBe(true);
  });
  it('allows recovery and resolution paths', () => {
    expect(isAllowedDisruptionTransition('investigating', 'recovery_in_progress')).toBe(true);
    expect(isAllowedDisruptionTransition('recovery_in_progress', 'resolved')).toBe(true);
    expect(isAllowedDisruptionTransition('resolved', 'closed')).toBe(true);
  });
  it('allows justified direct resolution but never reopens a closed case', () => {
    expect(isAllowedDisruptionTransition('open', 'closed')).toBe(true);
    expect(isAllowedDisruptionTransition('closed', 'investigating')).toBe(false);
    expect(isAllowedDisruptionTransition('open', 'unknown')).toBe(false);
  });
});
