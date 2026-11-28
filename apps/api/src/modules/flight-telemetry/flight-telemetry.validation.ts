import { z } from 'zod';
import mongoose from 'mongoose';
export const telemetryIdSchema=z.string().refine((v)=>mongoose.isValidObjectId(v),'Invalid operation ID.');
export const createTelemetrySchema=z.object({
 operationId:telemetryIdSchema,sourceName:z.string().trim().min(2).max(120),sourceRecordId:z.string().trim().min(1).max(180).optional(),
 classification:z.enum(['operator-entered','simulated']),observedAt:z.iso.datetime().transform(v=>new Date(v)),
 latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180),
 altitudeFeet:z.number().min(-2000).max(100000).optional(),groundSpeedKnots:z.number().min(0).max(1200).optional(),
 headingDegrees:z.number().min(0).max(359.9).optional(),onGround:z.boolean().optional(),
}).strict();
export const telemetryListQuerySchema=z.object({
 operationId:telemetryIdSchema.optional(),classification:z.enum(['operator-entered','simulated','provider-sourced']).optional(),
 page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(25),
}).strict();
