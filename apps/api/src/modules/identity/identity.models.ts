import { Schema, model } from 'mongoose';

const organizationSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, lowercase: true, trim: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, maxlength: 80 },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });
organizationSchema.index({ slug: 1 }, { unique: true });

const userSchema = new Schema({
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  displayName: { type: String, required: true, trim: true, maxlength: 120 },
  passwordHash: { type: String, required: true, select: false },
  status: { type: String, enum: ['active', 'disabled'], default: 'active', required: true },
  emailVerifiedAt: { type: Date },
  lastLoginAt: { type: Date },
}, { timestamps: true, versionKey: false });
userSchema.index({ email: 1 }, { unique: true });

const membershipSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  role: { type: String, enum: ['org_admin', 'operations_manager', 'airline_staff', 'viewer'], required: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true },
  invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, versionKey: false });
membershipSchema.index({ userId: 1, organizationId: 1 }, { unique: true });
membershipSchema.index({ organizationId: 1, role: 1, status: 1 });

const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date },
  replacedByHash: { type: String },
  createdFromIp: { type: String, maxlength: 64 },
  userAgent: { type: String, maxlength: 300 },
}, { timestamps: true, versionKey: false });
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshSessionSchema.index({ userId: 1, revokedAt: 1 });

const auditEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true, maxlength: 120 },
  resourceType: { type: String, required: true, maxlength: 80 },
  resourceId: { type: String, maxlength: 120 },
  outcome: { type: String, enum: ['success', 'denied'], default: 'success', required: true },
  requestId: { type: String, maxlength: 100 },
  ipAddress: { type: String, maxlength: 64 },
  metadata: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false }, versionKey: false });
auditEventSchema.index({ organizationId: 1, createdAt: -1 });
auditEventSchema.index({ actorUserId: 1, createdAt: -1 });

export const Organization = model('Organization', organizationSchema);
export const User = model('User', userSchema);
export const Membership = model('Membership', membershipSchema);
export const RefreshSession = model('RefreshSession', refreshSessionSchema);
export const AuditEvent = model('AuditEvent', auditEventSchema);
