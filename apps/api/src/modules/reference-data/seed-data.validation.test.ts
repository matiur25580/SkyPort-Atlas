import { describe, expect, it } from 'vitest';
import { internationalAirportIataCodes } from '../../data/international-airport-codes.js';
import { curatedAirlines } from '../../data/airline-seed.js';
describe('reference-data seed shortlist', () => {
  it('contains at least 100 unique airport candidates', () => {
    expect(internationalAirportIataCodes.length).toBeGreaterThanOrEqual(100);
    expect(new Set(internationalAirportIataCodes).size).toBe(internationalAirportIataCodes.length);
  });
  it('contains unique airline designators', () => {
    expect(new Set(curatedAirlines.map((airline) => airline.iataCode)).size).toBe(curatedAirlines.length);
    expect(curatedAirlines.length).toBeGreaterThanOrEqual(25);
  });
});
