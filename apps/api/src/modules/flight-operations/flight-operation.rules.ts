import type { flightStatuses } from '../flights/flight.model.js';
export type FlightOperationalStatus = (typeof flightStatuses)[number];
const transitions: Record<FlightOperationalStatus, readonly FlightOperationalStatus[]> = {
  scheduled: ['boarding', 'delayed', 'cancelled'],
  boarding: ['departed', 'delayed', 'cancelled'],
  departed: ['in_air'],
  in_air: ['landed'],
  landed: [],
  delayed: ['scheduled', 'boarding', 'cancelled'],
  cancelled: [],
};
export function canTransitionFlightStatus(from: FlightOperationalStatus, to: FlightOperationalStatus): boolean {
  return transitions[from].includes(to);
}
