import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { Flight } from './flight.model.js';

const ids = { airline: new mongoose.Types.ObjectId(), origin: new mongoose.Types.ObjectId(), destination: new mongoose.Types.ObjectId() };
function makeFlight(overrides: Record<string, unknown> = {}) {
  return new Flight({
    flightNumber: 'BA117', airlineId: ids.airline, originAirportId: ids.origin, destinationAirportId: ids.destination,
    scheduledDepartureAt: '2026-12-01T10:00:00.000Z', scheduledArrivalAt: '2026-12-01T18:00:00.000Z',
    dataClassification: 'seeded', status: 'scheduled', ...overrides,
  });
}

describe('flight model invariants', () => {
  it('accepts a valid flight schedule record', async () => {
    await expect(makeFlight().validate()).resolves.toBeUndefined();
  });
  it('rejects identical origin and destination airports', async () => {
    await expect(makeFlight({ destinationAirportId: ids.origin }).validate()).rejects.toHaveProperty('errors.destinationAirportId');
  });
  it('rejects an arrival that is not after departure', async () => {
    await expect(makeFlight({ scheduledArrivalAt: '2026-12-01T09:00:00.000Z' }).validate()).rejects.toHaveProperty('errors.scheduledArrivalAt');
  });
  it('rejects unknown flight statuses and data classifications', async () => {
    await expect(makeFlight({ status: 'airborne' }).validate()).rejects.toHaveProperty('errors.status');
    await expect(makeFlight({ dataClassification: 'live-ish' }).validate()).rejects.toHaveProperty('errors.dataClassification');
  });
});
