import { describe, expect, it } from 'vitest';
import { isAllowedBaggageTransition, summarizeBaggageStatuses } from './baggage.rules.js';

describe('baggage lifecycle', () => {
  it('allows the normal handling sequence', () => {
    expect(isAllowedBaggageTransition('accepted', 'screened')).toBe(true);
    expect(isAllowedBaggageTransition('screened', 'loaded')).toBe(true);
    expect(isAllowedBaggageTransition('loaded', 'in_transit')).toBe(true);
    expect(isAllowedBaggageTransition('in_transit', 'arrived')).toBe(true);
    expect(isAllowedBaggageTransition('arrived', 'claimed')).toBe(true);
  });

  it('allows exception recovery without allowing terminal-state mutation', () => {
    expect(isAllowedBaggageTransition('accepted', 'held')).toBe(true);
    expect(isAllowedBaggageTransition('held', 'screened')).toBe(true);
    expect(isAllowedBaggageTransition('misrouted', 'in_transit')).toBe(true);
    expect(isAllowedBaggageTransition('claimed', 'loaded')).toBe(false);
    expect(isAllowedBaggageTransition('returned', 'accepted')).toBe(false);
    expect(isAllowedBaggageTransition('lost', 'claimed')).toBe(false);
  });

  it('summarizes persisted statuses without inventing scan events', () => {
    expect(summarizeBaggageStatuses(['accepted', 'loaded', 'loaded', 'lost'])).toEqual({
      total: 4, accepted: 1, screened: 0, loaded: 2, inTransit: 0, arrived: 0,
      claimed: 0, held: 0, delayed: 0, misrouted: 0, lost: 1, returned: 0,
    });
  });
});
