import { z } from 'zod';

export const providerObservationSchema = z.object({
  sourceRecordId: z.string().trim().min(1).max(180),
  observedAt: z.coerce.date(),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  altitudeFeet: z.number().finite().min(-2000).max(100000).nullable().optional(),
  groundSpeedKnots: z.number().finite().min(0).max(1200).nullable().optional(),
  headingDegrees: z.number().finite().min(0).max(359.9).nullable().optional(),
  onGround: z.boolean().nullable().optional(),
}).strict();

export const providerBatchSchema = z.object({
  provider: z.string().trim().min(1).max(120),
  fetchedAt: z.coerce.date(),
  observations: z.array(providerObservationSchema).max(1000),
  cursor: z.string().max(512).optional(),
}).strict();
