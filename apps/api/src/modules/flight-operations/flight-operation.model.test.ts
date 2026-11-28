import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { FlightOperation } from './flight-operation.model.js';

const ids = { organization: new mongoose.Types.ObjectId(), flight: new mongoose.Types.ObjectId(), user: new mongoose.Types.ObjectId() };
function makeOperation(overrides: Record<string, unknown> = {}) {
  return new FlightOperation({
    organizationId: ids.organization, flightId: ids.flight, lastUpdatedByUserId: ids.user,
    operationalStatus: 'scheduled', statusSource: 'inherited-reference', ...overrides,
  });
}
describe('flight operation model', () => {
  it('accepts a tenant-owned operation record', async () => {
    await expect(makeOperation().validate()).resolves.toBeUndefined();
  });
  it('rejects invalid status and status provenance', async () => {
    await expect(makeOperation({ operationalStatus: 'airborne' }).validate()).rejects.toHaveProperty('errors.operationalStatus');
    await expect(makeOperation({ statusSource: 'live-provider' }).validate()).rejects.toHaveProperty('errors.statusSource');
  });
  it('rejects estimated arrival before estimated departure', async () => {
    await expect(makeOperation({ estimatedDepartureAt: '2026-12-01T10:00:00Z', estimatedArrivalAt: '2026-12-01T09:00:00Z' }).validate()).rejects.toHaveProperty('errors.estimatedArrivalAt');
  });
});
