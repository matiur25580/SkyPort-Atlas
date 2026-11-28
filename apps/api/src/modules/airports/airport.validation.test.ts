import { describe, expect, it } from 'vitest';
import { airportCodeSchema, airportListQuerySchema } from './airport.validation.js';
describe('airport reference validation', () => {
  it('normalizes IATA airport codes', () => { expect(airportCodeSchema.parse(' jfk ')).toBe('JFK'); });
  it('rejects malformed airport codes', () => { expect(airportCodeSchema.safeParse('JFK1').success).toBe(false); });
  it('applies bounded pagination defaults', () => {
    expect(airportListQuerySchema.parse({}).page).toBe(1);
    expect(airportListQuerySchema.parse({}).limit).toBe(25);
    expect(airportListQuerySchema.safeParse({ limit: 500 }).success).toBe(false);
  });
  it('normalizes country filters', () => { expect(airportListQuerySchema.parse({ countryCode: 'in' }).countryCode).toBe('IN'); });
});
