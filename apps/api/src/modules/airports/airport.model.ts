import { Schema, model, type InferSchemaType } from 'mongoose';
const airportSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  iataCode: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z0-9]{3}$/ },
  icaoCode: { type: String, uppercase: true, trim: true, match: /^[A-Z0-9]{4}$/ },
  municipality: { type: String, trim: true, maxlength: 120 },
  countryCode: { type: String, required: true, uppercase: true, match: /^[A-Z]{2}$/ },
  regionCode: { type: String, trim: true, uppercase: true },
  continent: { type: String, enum: ['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA'], required: true },
  airportType: { type: String, enum: ['large_airport', 'medium_airport'], required: true },
  scheduledService: { type: Boolean, required: true, default: false },
  location: { type: { type: String, enum: ['Point'], default: 'Point', required: true }, coordinates: { type: [Number], required: true, validate: { validator: (value: number[]) => value.length === 2 && Number.isFinite(value[0]) && Number.isFinite(value[1]) && value[0]! >= -180 && value[0]! <= 180 && value[1]! >= -90 && value[1]! <= 90, message: 'Coordinates must be [longitude, latitude] within valid ranges.' } } },
  elevationFt: { type: Number, min: -1500, max: 30000 },
  timezone: { type: String, trim: true, maxlength: 80 },
  officialWebsite: { type: String, trim: true, maxlength: 500 },
  runwayCount: { type: Number, min: 0 },
  longestRunwayLengthM: { type: Number, min: 0 },
  source: { type: String, required: true, enum: ['OurAirports'] },
  sourceRecordId: { type: String, required: true, trim: true },
  sourceUrl: { type: String, required: true },
  sourceLicense: { type: String, required: true },
  sourceSnapshotAt: { type: Date, required: true },
  verificationStatus: { type: String, enum: ['source-listed', 'operator-verified', 'needs-review'], default: 'source-listed', required: true },
  internationalHubCandidate: { type: Boolean, default: true, required: true },
}, { timestamps: true, versionKey: false });
airportSchema.index({ iataCode: 1 }, { unique: true });
airportSchema.index({ icaoCode: 1 }, { unique: true, sparse: true });
airportSchema.index({ countryCode: 1, continent: 1, airportType: 1 });
airportSchema.index({ name: 'text', municipality: 'text', iataCode: 'text', icaoCode: 'text' });
airportSchema.index({ location: '2dsphere' });
export type AirportDocument = InferSchemaType<typeof airportSchema>;
export const Airport = model('Airport', airportSchema);
