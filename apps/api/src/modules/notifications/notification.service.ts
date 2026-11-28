import { EventEmitter } from 'node:events';
import mongoose from 'mongoose';
import { Notification } from './notification.model.js';

type NotificationPayload = {
  organizationId: string;
  type: 'irops_created' | 'irops_status_changed' | 'booking_impact_updated';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  resourceType: 'disruption';
  resourceId: string;
};
const events = new EventEmitter();
events.setMaxListeners(0);

export async function publishNotification(input: NotificationPayload) {
  const notification = await Notification.create({
    ...input,
    organizationId: new mongoose.Types.ObjectId(input.organizationId),
    resourceId: new mongoose.Types.ObjectId(input.resourceId),
  });
  const payload = notification.toObject();
  events.emit(input.organizationId, payload);
  return payload;
}
export function subscribeToOrganizationNotifications(organizationId: string, listener: (payload: unknown) => void) {
  events.on(organizationId, listener);
  return () => events.off(organizationId, listener);
}
export async function listNotifications(input: { organizationId: string; unreadOnly: boolean; page: number; limit: number }) {
  const filter: Record<string, unknown> = { organizationId: input.organizationId };
  if (input.unreadOnly) filter.readAt = null;
  const skip = (input.page - 1) * input.limit;
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(input.limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ organizationId: input.organizationId, readAt: null }),
  ]);
  return { items, pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) }, unreadCount };
}
export async function markNotificationRead(organizationId: string, notificationId: string) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, organizationId },
    [{ $set: { readAt: { $ifNull: ['$readAt', '$$NOW'] } } }],
    { new: true },
  ).lean();
}
export async function markAllNotificationsRead(organizationId: string) {
  const result = await Notification.updateMany({ organizationId, readAt: null }, { $set: { readAt: new Date() } });
  return { modifiedCount: result.modifiedCount };
}
