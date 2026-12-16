import { describe, expect, it } from 'vitest';
import { Types } from 'mongoose';
import { buildTelemetryProviderReadinessPipeline } from './flight-telemetry.service.js';

describe('tenant-scoped provider readiness aggregation', () => {
  it('matches the authenticated organization before grouping telemetry classifications', () => {
    const organizationId = new Types.ObjectId('64b000000000000000000001');
    const pipeline = buildTelemetryProviderReadinessPipeline(organizationId.toString());

    expect(pipeline).toEqual([
      { $match: { organizationId } },
      {
        $group: {
          _id: '$classification',
          records: { $sum: 1 },
          latestObservedAt: { $max: '$observedAt' },
        },
      },
    ]);
  });

  it('builds isolated pipelines for different organizations', () => {
    const firstOrganization = new Types.ObjectId('64b000000000000000000001');
    const secondOrganization = new Types.ObjectId('64b000000000000000000002');

    const firstPipeline = buildTelemetryProviderReadinessPipeline(firstOrganization.toString());
    const secondPipeline = buildTelemetryProviderReadinessPipeline(secondOrganization.toString());

    expect(firstPipeline[0]).toEqual({ $match: { organizationId: firstOrganization } });
    expect(secondPipeline[0]).toEqual({ $match: { organizationId: secondOrganization } });
    expect(firstPipeline[0]).not.toEqual(secondPipeline[0]);
  });
});
