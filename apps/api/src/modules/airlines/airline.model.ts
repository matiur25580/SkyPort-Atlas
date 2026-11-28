import { Schema, model, type InferSchemaType } from 'mongoose';
const airlineSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  iataCode: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z0-9]{2}$/ },
  icaoCode: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z0-9]{3}$/ },
  callsign: { type: String, trim: true, uppercase: true, maxlength: 40 },
  countryCode: { type: String, required: true, uppercase: true, match: /^[A-Z]{2}$/ },
  officialWebsite: { type: String, trim: true, maxlength: 500 },
  operationalStatus: { type: String, enum: ['unverified', 'active', 'inactive'], default: 'unverified', required: true },
  source: { type: String, required: true, enum: ['manual-curation'] },
  sourceUrl: { type: String, required: true },
  sourceNote: { type: String, required: true },
  verificationStatus: { type: String, enum: ['needs-review', 'operator-verified'], default: 'needs-review', required: true },
}, { timestamps: true, versionKey: false });
airlineSchema.index({ iataCode: 1 }, { unique: true });
airlineSchema.index({ icaoCode: 1 }, { unique: true });
airlineSchema.index({ countryCode: 1, operationalStatus: 1 });
airlineSchema.index({ name: 'text', iataCode: 'text', icaoCode: 'text' });
export type AirlineDocument = InferSchemaType<typeof airlineSchema>;
export const Airline = model('Airline', airlineSchema);
