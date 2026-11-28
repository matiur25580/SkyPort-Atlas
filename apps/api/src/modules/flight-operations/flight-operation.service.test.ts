import { describe, expect, it } from 'vitest';
import { isAllowedOperationTransition } from './flight-operation.service.js';

describe('flight operation status transitions', () => {
  it('allows the normal departure-to-arrival lifecycle', () => {
    expect(isAllowedOperationTransition('scheduled', 'boarding')).toBe(true);
    expect(isAllowedOperationTransition('boarding', 'departed')).toBe(true);
    expect(isAllowedOperationTransition('departed', 'in_air')).toBe(true);
    expect(isAllowedOperationTransition('in_air', 'landed')).toBe(true);
  });
  it('allows delay handling but not reopening terminal states', () => {
    expect(isAllowedOperationTransition('scheduled', 'delayed')).toBe(true);
    expect(isAllowedOperationTransition('delayed', 'boarding')).toBe(true);
    expect(isAllowedOperationTransition('landed', 'boarding')).toBe(false);
    expect(isAllowedOperationTransition('cancelled', 'departed')).toBe(false);
  });
  it('rejects skipped or backward transitions', () => {
    expect(isAllowedOperationTransition('scheduled', 'landed')).toBe(false);
    expect(isAllowedOperationTransition('in_air', 'boarding')).toBe(false);
  });
});
