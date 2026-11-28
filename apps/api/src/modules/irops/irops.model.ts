import { Schema, model } from 'mongoose';

export const disruptionTypes = ['delay', 'cancellation', 'diversion', 'other'] as const;
export const disruptionSeverities = ['low', 'moderate', 'high', 'critical'] as const;
export const disruptionStatuses = ['open', 'investigating', 'recovery_in_progress', 'resolved', 'closed'] as const;

const disruptionSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  type: { type: String, enum: disruptionTypes, required: true, immutable: true },
  severity: { type: String, enum: disruptionSeverities, required: true, default: 'moderate' },
  status: { type: String, enum: disruptionStatuses, required: true, default: 'open' },
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000 },
  reasonCode: { type: String, trim: true, maxlength: 64 },
  estimatedDelayMinutes: { type: Number, min: 0, max: 10080 },
  divertedAirportCode: { type: String, trim: true, uppercase: true, minlength: 3, maxlength: 4 },
  affectedBookingIds: [{ type: Schema.Types.ObjectId, ref: 'Booking' }],
  recoveryPlan: { type: String, trim: true, maxlength: 3000 },
  resolutionNote: { type: String, trim: true, maxlength: 2000 },
  resolvedAt: { type: Date },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false, strict: 'throw' });
disruptionSchema.index({ organizationId: 1, status: 1, severity: 1, updatedAt: -1 });
disruptionSchema.index({ organizationId: 1, operationId: 1, createdAt: -1 });
disruptionSchema.index({ organizationId: 1, affectedBookingIds: 1 });
export const DisruptionCase = model('DisruptionCase', disruptionSchema);

const eventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  disruptionId: { type: Schema.Types.ObjectId, ref: 'DisruptionCase', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  eventType: { type: String, enum: ['case_created', 'details_updated', 'status_changed', 'booking_impact_recorded'], required: true, immutable: true },
  previousStatus: { type: String, enum: disruptionStatuses },
  nextStatus: { type: String, enum: disruptionStatuses },
  details: { type: Schema.Types.Mixed, default: {} },
  note: { type: String, trim: true, maxlength: 1000 },
  occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { versionKey: false, strict: 'throw' });
eventSchema.index({ organizationId: 1, disruptionId: 1, occurredAt: 1 });
eventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function rejectMutation() {
  throw new Error('Disruption events are append-only.');
});
export const DisruptionEvent = model('DisruptionEvent', eventSchema);
