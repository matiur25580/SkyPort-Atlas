import { Airline } from './airline.model.js';
import type { AirlineListQuery } from './airline.validation.js';
function escapeRegex(value: string): string { return value.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
export async function listAirlines(query: AirlineListQuery) {
  const filter: Record<string, unknown> = {};
  if (query.countryCode) filter.countryCode = query.countryCode;
  if (query.operationalStatus) filter.operationalStatus = query.operationalStatus;
  if (query.search) {
    const expression = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: expression }, { iataCode: expression }, { icaoCode: expression }, { callsign: expression }];
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([Airline.find(filter).sort({ name: 1 }).skip(skip).limit(query.limit).lean(), Airline.countDocuments(filter)]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
export async function getAirlineByIataCode(iataCode: string) { return Airline.findOne({ iataCode }).lean(); }
