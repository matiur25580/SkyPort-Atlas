import { Schema, model, type InferSchemaType } from 'mongoose';

const aircraftSchema = new Schema(
  {
    registration: { type: String, required: true, trim: true, uppercase: true, maxlength: 12 },
    manufacturer: { type: String, required: true, trim: true, maxlength: 100 },
    model: { type: String, required: true, trim: true, maxlength: 100 },
    icaoTypeCode: { type: String, trim: true, uppercase: true, match: /^[A-Z0-9]{3,4}$/ },
    seatCapacity: { type: Number, min: 1, max: 1000 },
    operatorAirlineId: { type: Schema.Types.ObjectId, ref: 'Airline' },
    dataClassification: { type: String, enum: ['provider-sourced', 'operator-entered', 'seeded', 'simulated'], required: true },
    sourceName: { type: String, trim: true, maxlength: 120 },
    sourceRecordId: { type: String, trim: true, maxlength: 180 },
    sourceUrl: { type: String, trim: true, maxlength: 500 },
    sourceObservedAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);
aircraftSchema.index({ registration: 1 }, { unique: true });
aircraftSchema.index({ operatorAirlineId: 1, model: 1 });
export type AircraftDocument = InferSchemaType<typeof aircraftSchema>;
export const Aircraft = model('Aircraft', aircraftSchema);
