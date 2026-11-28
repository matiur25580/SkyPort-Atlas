import { Schema, model, type InferSchemaType } from 'mongoose';

const auditLogSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true, maxlength: 120 },
  targetType: { type: String, maxlength: 80 },
  targetId: { type: String, maxlength: 80 },
  ipAddress: { type: String, maxlength: 80 },
  userAgent: { type: String, maxlength: 300 },
  metadata: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false }, versionKey: false });
auditLogSchema.index({ organizationId: 1, createdAt: -1 });
auditLogSchema.index({ actorUserId: 1, createdAt: -1 });
export type AuditLogDocument = InferSchemaType<typeof auditLogSchema>;
export const AuditLog = model('AuditLog', auditLogSchema);
