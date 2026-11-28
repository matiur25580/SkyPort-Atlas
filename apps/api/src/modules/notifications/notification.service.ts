import { EventEmitter } from 'node:events';
import mongoose from 'mongoose';
import { Notification } from './notification.model.js';

type NotificationPayload = {
  organizationId: string;
  type: 'irops_created' | 'irops_status_changed' | 'booking_impact_updated' | 'flight_status_changed' | 'baggage_created' | 'baggage_status_changed' | 'crew_assignment_created' | 'crew_assignment_status_changed' | 'gate_allocation_created' | 'gate_allocation_status_changed' | 'airport_resource_status_changed';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  resourceType: 'disruption' | 'flight_operation' | 'baggage' | 'crew_assignment' | 'gate_allocation' | 'airport_resource';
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
  const safePayload = notification.toObject();
  Reflect.deleteProperty(safePayload, 'readByUserIds');
  const payload = { ...safePayload, isRead: false };
  events.emit(input.organizationId, payload);
  return payload;
}
export function subscribeToOrganizationNotifications(organizationId: string, listener: (payload: unknown) => void) {
  events.on(organizationId, listener);
  return () => events.off(organizationId, listener);
}
export async function listNotifications(input: { organizationId: string; userId: string; unreadOnly: boolean; page: number; limit: number }) {
  const userId = new mongoose.Types.ObjectId(input.userId);
  const filter: Record<string, unknown> = { organizationId: input.organizationId };
  if (input.unreadOnly) filter.readByUserIds = { $ne: userId };
  const skip = (input.page - 1) * input.limit;
  const [documents, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(input.limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ organizationId: input.organizationId, readByUserIds: { $ne: userId } }),
  ]);
  const items = documents.map(({ readByUserIds, ...item }) => ({
    ...item,
    isRead: readByUserIds.some((id) => id.toString() === input.userId),
  }));
  return { items, pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) }, unreadCount };
}
export async function markNotificationRead(organizationId: string, userId: string, notificationId: string) {
  const document = await Notification.findOneAndUpdate(
    { _id: notificationId, organizationId },
    { $addToSet: { readByUserIds: new mongoose.Types.ObjectId(userId) } },
    { new: true },
  ).lean();
  if (!document) return null;
  const safeDocument = { ...document };
  Reflect.deleteProperty(safeDocument, 'readByUserIds');
  return { ...safeDocument, isRead: true };
}
export async function markAllNotificationsRead(organizationId: string, userId: string) {
  const result = await Notification.updateMany(
    { organizationId, readByUserIds: { $ne: new mongoose.Types.ObjectId(userId) } },
    { $addToSet: { readByUserIds: new mongoose.Types.ObjectId(userId) } },
  );
  return { modifiedCount: result.modifiedCount };
}
