import mongoose from 'mongoose';
import { Booking } from '../bookings/booking.model.js';
import { FlightOperation } from '../flight-operations/flight-operation.model.js';
import { DisruptionCase, DisruptionEvent } from './irops.model.js';

export class IropsConflictError extends Error {
  constructor(message: string) { super(message); this.name = 'IropsConflictError'; }
}
const transitions: Record<string, readonly string[]> = {
  open: ['investigating', 'recovery_in_progress', 'resolved', 'closed'],
  investigating: ['recovery_in_progress', 'resolved', 'closed'],
  recovery_in_progress: ['investigating', 'resolved', 'closed'],
  resolved: ['closed', 'investigating'],
  closed: [],
};
export function isAllowedDisruptionTransition(from: string, to: string): boolean {
  return transitions[from]?.includes(to) ?? false;
}
async function validateBookings(organizationId: string, operationFlightId: mongoose.Types.ObjectId, bookingIds: string[], session?: mongoose.ClientSession) {
  const ids = [...new Set(bookingIds)];
  if (ids.length !== bookingIds.length) throw new IropsConflictError('Affected booking IDs must be unique.');
  if (!ids.length) return [];
  const bookings = await Booking.find({ _id: { $in: ids }, organizationId, flightId: operationFlightId, status: { $in: ['confirmed', 'held'] } })
    .select('_id').session(session ?? null).lean();
  if (bookings.length !== ids.length) throw new IropsConflictError('Every affected booking must belong to this organization and flight and remain active.');
  return ids;
}
type CreatedDisruption = Record<string, unknown> & { _id: mongoose.Types.ObjectId; type: string; severity: string };
export async function createDisruption(input: {
  organizationId: string; userId: string; operationId: string; type: string; severity: string; title: string;
  description?: string; reasonCode?: string; estimatedDelayMinutes?: number; divertedAirportCode?: string;
  affectedBookingIds: string[]; recoveryPlan?: string;
}) {
  const operation = await FlightOperation.findOne({ _id: input.operationId, organizationId: input.organizationId }).select('_id flightId status');
  if (!operation) return null;
  if (['landed', 'cancelled'].includes(operation.status)) throw new IropsConflictError('A disruption cannot be opened against a landed or cancelled operation.');
  const bookingIds = await validateBookings(input.organizationId, operation.flightId, input.affectedBookingIds);
  const session = await mongoose.startSession();
  try {
    let created: CreatedDisruption | null = null;
    await session.withTransaction(async () => {
      const createdItems = await DisruptionCase.create([{
        organizationId: input.organizationId, operationId: operation._id, flightId: operation.flightId,
        type: input.type, severity: input.severity, title: input.title, description: input.description,
        reasonCode: input.reasonCode, estimatedDelayMinutes: input.estimatedDelayMinutes,
        divertedAirportCode: input.divertedAirportCode, affectedBookingIds: bookingIds,
        recoveryPlan: input.recoveryPlan, createdBy: input.userId, updatedBy: input.userId,
      }], { session });
      const item = createdItems[0];
      if (!item) throw new Error('Disruption case creation returned no document.');
      await DisruptionEvent.create([{
        organizationId: input.organizationId, disruptionId: item._id, operationId: operation._id,
        actorUserId: input.userId, eventType: 'case_created', nextStatus: 'open',
        details: { type: input.type, severity: input.severity, affectedBookingCount: bookingIds.length },
      }], { session });
      created = item.toObject() as unknown as CreatedDisruption;
    });
    return created;
  } finally { await session.endSession(); }
}
export async function listDisruptions(input: { organizationId: string; status?: string; severity?: string; type?: string; operationId?: string; page: number; limit: number }) {
  const filter: Record<string, unknown> = { organizationId: input.organizationId };
  if (input.status) filter.status = input.status;
  if (input.severity) filter.severity = input.severity;
  if (input.type) filter.type = input.type;
  if (input.operationId) filter.operationId = input.operationId;
  const skip = (input.page - 1) * input.limit;
  const [items, total] = await Promise.all([
    DisruptionCase.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(input.limit).populate({ path: 'operationId', select: 'status terminal gate estimatedDepartureAt' }).lean(),
    DisruptionCase.countDocuments(filter),
  ]);
  return { items, pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) } };
}
export async function getDisruption(organizationId: string, disruptionId: string) {
  return DisruptionCase.findOne({ _id: disruptionId, organizationId }).populate({ path: 'operationId', select: 'status terminal gate estimatedDepartureAt' }).lean();
}
export async function getDisruptionEvents(organizationId: string, disruptionId: string) {
  const exists = await DisruptionCase.exists({ _id: disruptionId, organizationId });
  if (!exists) return null;
  return DisruptionEvent.find({ organizationId, disruptionId }).sort({ occurredAt: 1 }).lean();
}
export async function changeDisruptionStatus(input: { organizationId: string; userId: string; disruptionId: string; status: string; note?: string; resolutionNote?: string }) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const item = await DisruptionCase.findOne({ _id: input.disruptionId, organizationId: input.organizationId }).session(session);
      if (!item) return;
      if (!isAllowedDisruptionTransition(item.status, input.status)) throw new IropsConflictError(`Disruption transition from ${item.status} to ${input.status} is not allowed.`);
      const previousStatus = item.status;
      item.status = input.status as typeof item.status;
      item.updatedBy = new mongoose.Types.ObjectId(input.userId);
      if (input.resolutionNote) item.resolutionNote = input.resolutionNote;
      if (input.status === 'resolved' || input.status === 'closed') item.resolvedAt = item.resolvedAt ?? new Date();
      if (input.status === 'investigating' || input.status === 'recovery_in_progress') { item.resolvedAt = undefined; item.resolutionNote = undefined; }
      await item.save({ session });
      await DisruptionEvent.create([{
        organizationId: input.organizationId, disruptionId: item._id, operationId: item.operationId,
        actorUserId: input.userId, eventType: 'status_changed', previousStatus, nextStatus: input.status, note: input.note,
      }], { session });
      updated = item.toObject();
    });
    return updated;
  } finally { await session.endSession(); }
}
export async function addAffectedBookings(input: { organizationId: string; userId: string; disruptionId: string; bookingIds: string[]; note?: string }) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const item = await DisruptionCase.findOne({ _id: input.disruptionId, organizationId: input.organizationId }).session(session);
      if (!item) return;
      if (['resolved', 'closed'].includes(item.status)) throw new IropsConflictError('Affected bookings cannot be changed on a resolved or closed case.');
      const existing = item.affectedBookingIds.map((id) => id.toString());
      const additions = input.bookingIds.filter((id) => !existing.includes(id));
      const merged = [...existing, ...additions];
      const ids = await validateBookings(input.organizationId, item.flightId, merged, session);
      item.affectedBookingIds = ids.map((id) => new mongoose.Types.ObjectId(id));
      item.updatedBy = new mongoose.Types.ObjectId(input.userId);
      await item.save({ session });
      await DisruptionEvent.create([{
        organizationId: input.organizationId, disruptionId: item._id, operationId: item.operationId,
        actorUserId: input.userId, eventType: 'booking_impact_recorded',
        details: { addedBookingCount: additions.length, totalAffectedBookingCount: ids.length }, note: input.note,
      }], { session });
      updated = item.toObject();
    });
    return updated;
  } finally { await session.endSession(); }
}
