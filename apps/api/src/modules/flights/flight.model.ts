import { Schema, model, type InferSchemaType } from 'mongoose';

export const flightStatuses = ['scheduled', 'boarding', 'departed', 'in_air', 'landed', 'delayed', 'cancelled'] as const;
export const flightDataClassifications = ['provider-sourced', 'operator-entered', 'seeded', 'simulated'] as const;

const flightSchema = new Schema(
  {
    flightNumber: { type: String, required: true, trim: true, uppercase: true, match: /^[A-Z0-9]{2,3}[0-9]{1,4}[A-Z]?$/, maxlength: 8 },
    airlineId: { type: Schema.Types.ObjectId, ref: 'Airline', required: true },
    aircraftId: { type: Schema.Types.ObjectId, ref: 'Aircraft' },
    originAirportId: { type: Schema.Types.ObjectId, ref: 'Airport', required: true },
    destinationAirportId: { type: Schema.Types.ObjectId, ref: 'Airport', required: true },
    scheduledDepartureAt: { type: Date, required: true },
    scheduledArrivalAt: { type: Date, required: true },
    estimatedDepartureAt: { type: Date },
    estimatedArrivalAt: { type: Date },
    actualDepartureAt: { type: Date },
    actualArrivalAt: { type: Date },
    status: { type: String, enum: flightStatuses, required: true, default: 'scheduled' },
    dataClassification: { type: String, enum: flightDataClassifications, required: true },
    sourceName: { type: String, trim: true, maxlength: 120 },
    sourceRecordId: { type: String, trim: true, maxlength: 180 },
    sourceUrl: { type: String, trim: true, maxlength: 500 },
    sourceObservedAt: { type: Date },
    freshnessExpiresAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);
flightSchema.pre('validate', function validateFlight() {
  if (this.originAirportId && this.destinationAirportId && this.originAirportId.equals(this.destinationAirportId)) {
    this.invalidate('destinationAirportId', 'Origin and destination airports must be different.');
  }
  if (this.scheduledDepartureAt && this.scheduledArrivalAt && this.scheduledArrivalAt <= this.scheduledDepartureAt) {
    this.invalidate('scheduledArrivalAt', 'Scheduled arrival must be after scheduled departure.');
  }
});
flightSchema.index({ airlineId: 1, flightNumber: 1, scheduledDepartureAt: 1 }, { unique: true });
flightSchema.index({ scheduledDepartureAt: 1, status: 1 });
flightSchema.index({ originAirportId: 1, scheduledDepartureAt: 1 });
flightSchema.index({ destinationAirportId: 1, scheduledArrivalAt: 1 });
flightSchema.index({ aircraftId: 1, scheduledDepartureAt: 1 });
flightSchema.index({ dataClassification: 1, sourceObservedAt: -1 });
export type FlightDocument = InferSchemaType<typeof flightSchema>;
export const Flight = model('Flight', flightSchema);
