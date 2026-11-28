import { describe, expect, it } from 'vitest';
import { canTransitionFlightStatus } from './flight-operation.rules.js';

describe('flight operation status transitions', () => {
  it('allows valid forward operational transitions', () => {
    expect(canTransitionFlightStatus('scheduled', 'boarding')).toBe(true);
    expect(canTransitionFlightStatus('boarding', 'departed')).toBe(true);
    expect(canTransitionFlightStatus('departed', 'in_air')).toBe(true);
    expect(canTransitionFlightStatus('in_air', 'landed')).toBe(true);
  });
  it('allows documented disruption recovery paths', () => {
    expect(canTransitionFlightStatus('scheduled', 'delayed')).toBe(true);
    expect(canTransitionFlightStatus('delayed', 'boarding')).toBe(true);
    expect(canTransitionFlightStatus('delayed', 'cancelled')).toBe(true);
  });
  it('rejects regressions and terminal-state changes', () => {
    expect(canTransitionFlightStatus('landed', 'in_air')).toBe(false);
    expect(canTransitionFlightStatus('cancelled', 'scheduled')).toBe(false);
    expect(canTransitionFlightStatus('in_air', 'boarding')).toBe(false);
    expect(canTransitionFlightStatus('scheduled', 'landed')).toBe(false);
  });
});
