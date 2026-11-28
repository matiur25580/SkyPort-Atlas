import { describe, expect, it } from 'vitest';
import { airlineCodeSchema, airlineListQuerySchema } from './airline.validation.js';
describe('airline reference validation', () => {
  it('normalizes two-character airline designators', () => { expect(airlineCodeSchema.parse(' 6e ')).toBe('6E'); });
  it('rejects malformed airline designators', () => { expect(airlineCodeSchema.safeParse('AAL').success).toBe(false); });
  it('rejects unbounded pagination', () => {
    expect(airlineListQuerySchema.safeParse({ page: 0 }).success).toBe(false);
    expect(airlineListQuerySchema.parse({}).limit).toBe(25);
  });
});
