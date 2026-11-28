import { Schema, model, type InferSchemaType } from 'mongoose';
import { flightDataClassifications, flightStatuses } from './flight.model.js';

const flightStatusEventSchema = new Schema(
  {
    flightId: { type: Schema.Types.ObjectId, ref: 'Flight', required: true, immutable: true },
    previousStatus: { type: String, enum: flightStatuses, immutable: true },
    nextStatus: { type: String, enum: flightStatuses, required: true, immutable: true },
    occurredAt: { type: Date, required: true, immutable: true },
    recordedAt: { type: Date, required: true, default: Date.now, immutable: true },
    dataClassification: { type: String, enum: flightDataClassifications, required: true, immutable: true },
    sourceName: { type: String, trim: true, maxlength: 120, immutable: true },
    sourceRecordId: { type: String, trim: true, maxlength: 180, immutable: true },
    note: { type: String, trim: true, maxlength: 500, immutable: true },
  },
  { versionKey: false, timestamps: false },
);
flightStatusEventSchema.index({ flightId: 1, occurredAt: -1 });
export type FlightStatusEventDocument = InferSchemaType<typeof flightStatusEventSchema>;
export const FlightStatusEvent = model('FlightStatusEvent', flightStatusEventSchema);
