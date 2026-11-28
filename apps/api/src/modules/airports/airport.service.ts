import { Airport } from './airport.model.js';
import type { AirportListQuery } from './airport.validation.js';
function escapeRegex(value: string): string { return value.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
export async function listAirports(query: AirportListQuery) {
  const filter: Record<string, unknown> = {};
  if (query.countryCode) filter.countryCode = query.countryCode;
  if (query.continent) filter.continent = query.continent;
  if (query.airportType) filter.airportType = query.airportType;
  if (query.search) {
    const expression = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: expression }, { municipality: expression }, { iataCode: expression }, { icaoCode: expression }];
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([Airport.find(filter).sort({ name: 1 }).skip(skip).limit(query.limit).lean(), Airport.countDocuments(filter)]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
export async function getAirportByIataCode(iataCode: string) { return Airport.findOne({ iataCode }).lean(); }
