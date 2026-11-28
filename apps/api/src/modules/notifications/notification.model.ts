import { Schema, model } from 'mongoose';

export const notificationTypes = ['irops_created', 'irops_status_changed', 'booking_impact_updated'] as const;
export const notificationSeverities = ['info', 'warning', 'critical'] as const;

const notificationSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  type: { type: String, enum: notificationTypes, required: true, immutable: true },
  severity: { type: String, enum: notificationSeverities, required: true, default: 'info', immutable: true },
  title: { type: String, required: true, trim: true, maxlength: 160, immutable: true },
  message: { type: String, required: true, trim: true, maxlength: 1000, immutable: true },
  resourceType: { type: String, required: true, enum: ['disruption'], immutable: true },
  resourceId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  readByUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true, versionKey: false, strict: 'throw' });
notificationSchema.index({ organizationId: 1, createdAt: -1 });
notificationSchema.index({ organizationId: 1, readByUserIds: 1, createdAt: -1 });
export const Notification = model('Notification', notificationSchema);
