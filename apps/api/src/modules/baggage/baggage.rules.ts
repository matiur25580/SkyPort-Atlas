export const baggageTransitions: Record<string, readonly string[]> = {
  accepted: ['screened', 'held', 'delayed', 'returned'],
  screened: ['loaded', 'held', 'delayed', 'misrouted', 'returned'],
  loaded: ['in_transit', 'delayed', 'misrouted', 'held'],
  in_transit: ['arrived', 'delayed', 'misrouted', 'lost'],
  arrived: ['claimed', 'held', 'misrouted', 'lost'],
  held: ['screened', 'loaded', 'returned', 'lost'],
  delayed: ['screened', 'loaded', 'in_transit', 'arrived', 'misrouted', 'lost', 'returned'],
  misrouted: ['in_transit', 'arrived', 'returned', 'lost'],
  lost: ['found'],
  claimed: [],
  returned: [],
};

export function isAllowedBaggageTransition(from: string, to: string): boolean {
  if (from === 'lost' && to === 'found') return true;
  return baggageTransitions[from]?.includes(to) ?? false;
}

export type ReconciliationBag = {
  status: string;
  originAirportId: string;
  destinationAirportId: string;
};

export function reconcileBaggage(bags: ReconciliationBag[], expectedBagIds: Set<string>) {
  const acceptedIds = new Set(bags.map((bag) => (bag as ReconciliationBag & { id?: string }).id).filter(Boolean));
  const notLoaded = bags.filter((bag) => ['accepted', 'screened', 'held', 'delayed'].includes(bag.status)).length;
  const misrouted = bags.filter((bag) => bag.status === 'misrouted').length;
  const unresolvedExceptions = bags.filter((bag) => ['held', 'delayed', 'misrouted', 'lost'].includes(bag.status)).length;
  const unexpected = [...acceptedIds].filter((id) => !expectedBagIds.has(id)).length;
  return { recordedBags: bags.length, notLoaded, misrouted, unresolvedExceptions, unexpected };
}
