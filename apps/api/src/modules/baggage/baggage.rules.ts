export const baggageTransitions: Record<string, readonly string[]> = {
  accepted: ['screened', 'held', 'delayed', 'returned'],
  screened: ['loaded', 'held', 'delayed', 'misrouted', 'returned'],
  loaded: ['in_transit', 'delayed', 'misrouted', 'held'],
  in_transit: ['arrived', 'delayed', 'misrouted', 'lost'],
  arrived: ['claimed', 'held', 'misrouted', 'lost'],
  held: ['screened', 'loaded', 'returned', 'lost'],
  delayed: ['screened', 'loaded', 'in_transit', 'arrived', 'misrouted', 'lost', 'returned'],
  misrouted: ['in_transit', 'arrived', 'returned', 'lost'],
  lost: [],
  claimed: [],
  returned: [],
};

export function isAllowedBaggageTransition(from: string, to: string): boolean {
  return baggageTransitions[from]?.includes(to) ?? false;
}

export function summarizeBaggageStatuses(statuses: string[]) {
  return {
    total: statuses.length,
    accepted: statuses.filter((status) => status === 'accepted').length,
    screened: statuses.filter((status) => status === 'screened').length,
    loaded: statuses.filter((status) => status === 'loaded').length,
    inTransit: statuses.filter((status) => status === 'in_transit').length,
    arrived: statuses.filter((status) => status === 'arrived').length,
    claimed: statuses.filter((status) => status === 'claimed').length,
    held: statuses.filter((status) => status === 'held').length,
    delayed: statuses.filter((status) => status === 'delayed').length,
    misrouted: statuses.filter((status) => status === 'misrouted').length,
    lost: statuses.filter((status) => status === 'lost').length,
    returned: statuses.filter((status) => status === 'returned').length,
  };
}
