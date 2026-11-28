import { Schema, model, type InferSchemaType } from 'mongoose';
import { flightStatuses } from '../flights/flight.model.js';

const flightOperationSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  operationalStatus: { type: String, enum: flightStatuses, required: true },
  statusSource: { type: String, enum: ['inherited-reference', 'operator-entered'], required: true, default: 'inherited-reference' },
  terminal: { type: String, trim: true, maxlength: 40 },
  gate: { type: String, trim: true, uppercase: true, maxlength: 12 },
  estimatedDepartureAt: { type: Date },
  estimatedArrivalAt: { type: Date },
  actualDepartureAt: { type: Date },
  actualArrivalAt: { type: Date },
  delayReason: { type: String, trim: true, maxlength: 500 },
  cancellationReason: { type: String, trim: true, maxlength: 500 },
  operationalNote: { type: String, trim: true, maxlength: 1000 },
  lastUpdatedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, optimisticConcurrency: true });

flightOperationSchema.pre('validate', function validateOperation() {
  if (this.estimatedDepartureAt && this.estimatedArrivalAt && this.estimatedArrivalAt <= this.estimatedDepartureAt) {
    this.invalidate('estimatedArrivalAt', 'Estimated arrival must be after estimated departure.');
  }
  if (this.actualDepartureAt && this.actualArrivalAt && this.actualArrivalAt <= this.actualDepartureAt) {
    this.invalidate('actualArrivalAt', 'Actual arrival must be after actual departure.');
  }
});
flightOperationSchema.index({ organizationId: 1, flightId: 1 }, { unique: true });
flightOperationSchema.index({ organizationId: 1, operationalStatus: 1, updatedAt: -1 });
flightOperationSchema.index({ organizationId: 1, createdAt: -1 });
export type FlightOperationDocument = InferSchemaType<typeof flightOperationSchema>;
export const FlightOperation = model('FlightOperation', flightOperationSchema);
