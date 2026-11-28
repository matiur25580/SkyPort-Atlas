import { Airline } from '../airlines/airline.model.js';
import { Airport } from '../airports/airport.model.js';
import { Flight } from './flight.model.js';
import { FlightStatusEvent } from './flight-status-event.model.js';
import type { FlightListQuery } from './flight.validation.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
}

export async function listFlights(query: FlightListQuery) {
  const [origin, destination, airline] = await Promise.all([
    query.origin ? Airport.findOne({ iataCode: query.origin }).select('_id').lean() : null,
    query.destination ? Airport.findOne({ iataCode: query.destination }).select('_id').lean() : null,
    query.airline ? Airline.findOne({ iataCode: query.airline }).select('_id').lean() : null,
  ]);
  if ((query.origin && !origin) || (query.destination && !destination) || (query.airline && !airline)) {
    return { items: [], pagination: { page: query.page, limit: query.limit, total: 0, totalPages: 0 } };
  }
  const filter: Record<string, unknown> = {};
  if (origin) filter.originAirportId = origin._id;
  if (destination) filter.destinationAirportId = destination._id;
  if (airline) filter.airlineId = airline._id;
  if (query.status) filter.status = query.status;
  if (query.search) filter.flightNumber = new RegExp(escapeRegex(query.search), 'i');
  if (query.departureFrom || query.departureTo) {
    filter.scheduledDepartureAt = {
      ...(query.departureFrom ? { $gte: query.departureFrom } : {}),
      ...(query.departureTo ? { $lt: query.departureTo } : {}),
    };
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Flight.find(filter).sort({ scheduledDepartureAt: 1, flightNumber: 1 }).skip(skip).limit(query.limit)
      .populate('airlineId', 'name iataCode icaoCode')
      .populate('originAirportId', 'name iataCode icaoCode municipality countryCode timezone')
      .populate('destinationAirportId', 'name iataCode icaoCode municipality countryCode timezone')
      .populate('aircraftId', 'registration manufacturer model icaoTypeCode seatCapacity').lean(),
    Flight.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function getFlightById(id: string) {
  return Flight.findById(id)
    .populate('airlineId', 'name iataCode icaoCode')
    .populate('originAirportId', 'name iataCode icaoCode municipality countryCode timezone')
    .populate('destinationAirportId', 'name iataCode icaoCode municipality countryCode timezone')
    .populate('aircraftId', 'registration manufacturer model icaoTypeCode seatCapacity').lean();
}

export async function getFlightStatusHistory(flightId: string) {
  return FlightStatusEvent.find({ flightId }).sort({ occurredAt: 1, recordedAt: 1 }).lean();
}
