import { Schema, model, type InferSchemaType } from 'mongoose';
import { organizationRoles } from './identity.types.js';

const organizationMembershipSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: organizationRoles, required: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true },
  addedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });
organizationMembershipSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
organizationMembershipSchema.index({ userId: 1, status: 1 });
organizationMembershipSchema.index({ organizationId: 1, role: 1, status: 1 });
export type OrganizationMembershipDocument = InferSchemaType<typeof organizationMembershipSchema>;
export const OrganizationMembership = model('OrganizationMembership', organizationMembershipSchema);
