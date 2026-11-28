import { describe, expect, it } from 'vitest';
import { Aircraft } from './aircraft.model.js';

describe('aircraft reference model', () => {
  it('requires core identity and provenance fields', async () => {
    const aircraft = new Aircraft({});
    await expect(aircraft.validate()).rejects.toMatchObject({ errors: {
      registration: expect.anything(), manufacturer: expect.anything(), model: expect.anything(), dataClassification: expect.anything(),
    } });
  });
  it('rejects an invalid ICAO aircraft type code', async () => {
    const aircraft = new Aircraft({
      registration: 'N123AB', manufacturer: 'Example', model: 'Example 100',
      icaoTypeCode: 'TOOLONG', dataClassification: 'seeded',
    });
    await expect(aircraft.validate()).rejects.toHaveProperty('errors.icaoTypeCode');
  });
});
