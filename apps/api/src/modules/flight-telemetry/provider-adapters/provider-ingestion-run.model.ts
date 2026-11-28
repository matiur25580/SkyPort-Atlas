import { Schema, model, type InferSchemaType } from 'mongoose';

export const providerRunStatuses = ['queued', 'running', 'succeeded', 'partial', 'failed', 'skipped'] as const;
export const providerRunTriggers = ['scheduled', 'manual', 'replay'] as const;

const schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  providerId: { type: String, required: true, trim: true, lowercase: true, maxlength: 120, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', immutable: true },
  correlationId: { type: String, required: true, maxlength: 120, immutable: true },
  trigger: { type: String, enum: providerRunTriggers, required: true, immutable: true },
  status: { type: String, enum: providerRunStatuses, required: true, immutable: true },
  startedAt: { type: Date, required: true, immutable: true },
  finishedAt: { type: Date, immutable: true },
  fetchedCount: { type: Number, required: true, min: 0, immutable: true, default: 0 },
  insertedCount: { type: Number, required: true, min: 0, immutable: true, default: 0 },
  duplicateCount: { type: Number, required: true, min: 0, immutable: true, default: 0 },
  rejectedCount: { type: Number, required: true, min: 0, immutable: true, default: 0 },
  retryCount: { type: Number, required: true, min: 0, immutable: true, default: 0 },
  failureCode: { type: String, maxlength: 80, immutable: true },
}, { timestamps: true, versionKey: false, strict: 'throw' });

schema.index({ organizationId: 1, startedAt: -1 });
schema.index({ organizationId: 1, providerId: 1, startedAt: -1 });
schema.index({ organizationId: 1, correlationId: 1 }, { unique: true });

export type ProviderIngestionRunDocument = InferSchemaType<typeof schema>;
export const ProviderIngestionRun = model('ProviderIngestionRun', schema);
