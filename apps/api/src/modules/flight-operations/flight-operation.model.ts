import { Schema, model, type InferSchemaType } from 'mongoose';

export const operationStatuses = ['scheduled', 'boarding', 'departed', 'in_air', 'landed', 'delayed', 'cancelled'] as const;
const operationSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
  status: { type: String, enum: operationStatuses, required: true, default: 'scheduled' },
  terminal: { type: String, trim: true, maxlength: 40 },
  gate: { type: String, trim: true, maxlength: 24 },
  estimatedDepartureAt: { type: Date },
  estimatedArrivalAt: { type: Date },
  actualDepartureAt: { type: Date },
  actualArrivalAt: { type: Date },
  operationalNote: { type: String, trim: true, maxlength: 1000 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });
operationSchema.index({ organizationId: 1, flightId: 1 }, { unique: true });
operationSchema.index({ organizationId: 1, status: 1, updatedAt: -1 });
operationSchema.index({ organizationId: 1, createdAt: -1 });
export type FlightOperationDocument = InferSchemaType<typeof operationSchema>;
export const FlightOperation = model('FlightOperation', operationSchema);
