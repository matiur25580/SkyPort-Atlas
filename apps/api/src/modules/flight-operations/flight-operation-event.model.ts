import { Schema, model } from 'mongoose';
import { operationStatuses } from './flight-operation.model.js';

const eventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  eventType: { type: String, enum: ['created', 'status_changed', 'details_updated'], required: true, immutable: true },
  previousStatus: { type: String, enum: operationStatuses },
  nextStatus: { type: String, enum: operationStatuses },
  note: { type: String, trim: true, maxlength: 1000 },
  occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { versionKey: false });
eventSchema.index({ organizationId: 1, operationId: 1, occurredAt: 1 });
eventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function rejectMutation() {
  throw new Error('Flight operation events are append-only.');
});
export const FlightOperationEvent = model('FlightOperationEvent', eventSchema);
