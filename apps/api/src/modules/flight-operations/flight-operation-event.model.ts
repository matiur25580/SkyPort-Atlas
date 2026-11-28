import { Schema, model, type InferSchemaType } from 'mongoose';
import { flightStatuses } from '../flights/flight.model.js';

const flightOperationEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  previousStatus: { type: String, enum: flightStatuses, immutable: true },
  nextStatus: { type: String, enum: flightStatuses, required: true, immutable: true },
  source: { type: String, enum: ['inherited-reference', 'operator-entered'], required: true, immutable: true },
  reason: { type: String, trim: true, maxlength: 500, immutable: true },
  occurredAt: { type: Date, required: true, immutable: true },
  recordedAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { versionKey: false, timestamps: false });
flightOperationEventSchema.index({ organizationId: 1, operationId: 1, occurredAt: -1 });
flightOperationEventSchema.index({ organizationId: 1, flightId: 1, recordedAt: -1 });
const rejectMutation = function () { throw new Error('Flight operation events are append-only.'); };
flightOperationEventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete', 'replaceOne'], rejectMutation);
export type FlightOperationEventDocument = InferSchemaType<typeof flightOperationEventSchema>;
export const FlightOperationEvent = model('FlightOperationEvent', flightOperationEventSchema);
