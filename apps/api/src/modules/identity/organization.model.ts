import { Schema, model, type InferSchemaType } from 'mongoose';

const organizationSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 80 },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true },
  createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });
organizationSchema.index({ slug: 1 }, { unique: true });
export type OrganizationDocument = InferSchemaType<typeof organizationSchema>;
export const Organization = model('Organization', organizationSchema);
