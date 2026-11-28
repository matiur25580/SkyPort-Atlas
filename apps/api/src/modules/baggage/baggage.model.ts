import { Schema, model } from 'mongoose';

export const baggageStatuses = ['accepted', 'screened', 'loaded', 'in_transit', 'arrived', 'claimed', 'held', 'delayed', 'misrouted', 'lost', 'returned'] as const;
export const baggageEventTypes = ['bag_accepted', 'status_changed'] as const;

const baggageSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', immutable: true },
  ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', immutable: true },
  passengerIndex: { type: Number, min: 0, max: 8 },
  bagTag: { type: String, required: true, trim: true, uppercase: true, minlength: 6, maxlength: 32, immutable: true },
  bagType: { type: String, enum: ['checked', 'cabin', 'special'], required: true },
  weight: { type: Number, min: 0.1, max: 150, required: true },
  weightUnit: { type: String, enum: ['kg', 'lb'], required: true, default: 'kg' },
  originAirportId: { type: Schema.Types.ObjectId, ref: 'Airport', required: true, immutable: true },
  destinationAirportId: { type: Schema.Types.ObjectId, ref: 'Airport', required: true, immutable: true },
  status: { type: String, enum: baggageStatuses, required: true, default: 'accepted' },
  exceptionCode: { type: String, enum: ['security_hold', 'weight_issue', 'routing_error', 'transfer_missed', 'unknown'], default: undefined },
  acceptedAt: { type: Date, required: true, default: Date.now, immutable: true },
  lastHandledAt: { type: Date, required: true, default: Date.now },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false, strict: 'throw' });
baggageSchema.index({ organizationId: 1, bagTag: 1 }, { unique: true });
baggageSchema.index({ organizationId: 1, operationId: 1, status: 1, createdAt: -1 });
baggageSchema.index({ organizationId: 1, bookingId: 1 });
baggageSchema.index({ organizationId: 1, ticketId: 1 });

const eventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  baggageId: { type: Schema.Types.ObjectId, ref: 'Baggage', required: true, immutable: true },
  operationId: { type: Schema.Types.ObjectId, ref: 'FlightOperation', required: true, immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  eventType: { type: String, enum: baggageEventTypes, required: true, immutable: true },
  previousStatus: { type: String, enum: baggageStatuses },
  nextStatus: { type: String, enum: baggageStatuses, required: true, immutable: true },
  exceptionCode: { type: String, enum: ['security_hold', 'weight_issue', 'routing_error', 'transfer_missed', 'unknown'] },
  note: { type: String, trim: true, maxlength: 500 },
  occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { versionKey: false, strict: 'throw' });
eventSchema.index({ organizationId: 1, baggageId: 1, occurredAt: 1 });
eventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function rejectMutation() {
  throw new Error('Baggage events are append-only.');
});

export const Baggage = model('Baggage', baggageSchema);
export const BaggageEvent = model('BaggageEvent', eventSchema);
