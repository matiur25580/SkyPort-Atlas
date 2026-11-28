import mongoose from 'mongoose';
import { Booking, Ticket } from '../bookings/booking.model.js';
import { FlightOperation } from '../flight-operations/flight-operation.model.js';
import { Baggage, BaggageEvent } from './baggage.model.js';
import { isAllowedBaggageTransition } from './baggage.rules.js';

export async function createBaggage(input: {
  organizationId: string; userId: string; operationId: string; bookingId?: string; ticketId?: string;
  passengerIndex?: number; bagTag: string; bagType: string; weight: number; weightUnit: string;
  originAirportId: string; destinationAirportId: string;
}) {
  const operation = await FlightOperation.findOne({ _id: input.operationId, organizationId: input.organizationId }).select('_id flightId status');
  if (!operation || ['landed', 'cancelled'].includes(operation.status)) return null;
  if (input.bookingId) {
    const booking = await Booking.findOne({ _id: input.bookingId, organizationId: input.organizationId, flightId: operation.flightId, status: 'confirmed' }).select('_id passengerCount');
    if (!booking || (input.passengerIndex !== undefined && input.passengerIndex >= booking.passengerCount)) {
      const error = new Error('Booking is not confirmed for this tenant flight or passenger index is invalid.');
      error.name = 'BaggageAssociationError'; throw error;
    }
    if (input.ticketId) {
      const ticket = await Ticket.findOne({ _id: input.ticketId, organizationId: input.organizationId, bookingId: booking._id, flightId: operation.flightId, passengerIndex: input.passengerIndex, status: 'issued' }).select('_id');
      if (!ticket) { const error = new Error('An issued ticket matching this booking and passenger is required.'); error.name = 'BaggageAssociationError'; throw error; }
    }
  } else if (input.ticketId || input.passengerIndex !== undefined) {
    const error = new Error('Ticket and passenger association requires a booking.'); error.name = 'BaggageAssociationError'; throw error;
  }

  const session = await mongoose.startSession();
  try {
    let created: unknown = null;
    await session.withTransaction(async () => {
      const [bag] = await Baggage.create([{
        organizationId: input.organizationId, operationId: operation._id, flightId: operation.flightId,
        bookingId: input.bookingId, ticketId: input.ticketId, passengerIndex: input.passengerIndex,
        bagTag: input.bagTag, bagType: input.bagType, weight: input.weight, weightUnit: input.weightUnit,
        originAirportId: input.originAirportId, destinationAirportId: input.destinationAirportId,
        status: 'accepted', createdBy: input.userId, updatedBy: input.userId,
      }], { session });
      await BaggageEvent.create([{
        organizationId: input.organizationId, baggageId: bag._id, operationId: operation._id,
        actorUserId: input.userId, eventType: 'bag_accepted', nextStatus: 'accepted',
      }], { session });
      created = bag.toObject();
    });
    return created;
  } finally { await session.endSession(); }
}

export async function listBaggage(input: { organizationId: string; operationId?: string; status?: string; bagTag?: string; page: number; limit: number }) {
  const filter: Record<string, unknown> = { organizationId: input.organizationId };
  if (input.operationId) filter.operationId = input.operationId;
  if (input.status) filter.status = input.status;
  if (input.bagTag) filter.bagTag = { $regex: input.bagTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const skip = (input.page - 1) * input.limit;
  const [items, total] = await Promise.all([
    Baggage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(input.limit).lean(),
    Baggage.countDocuments(filter),
  ]);
  return { items, pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) } };
}

export async function getBaggage(organizationId: string, baggageId: string) {
  return Baggage.findOne({ _id: baggageId, organizationId }).lean();
}

export async function getBaggageEvents(organizationId: string, baggageId: string) {
  const exists = await Baggage.exists({ _id: baggageId, organizationId });
  if (!exists) return null;
  return BaggageEvent.find({ organizationId, baggageId }).sort({ occurredAt: 1 }).lean();
}

export async function changeBaggageStatus(input: {
  organizationId: string; userId: string; baggageId: string; status: string; exceptionCode?: string; note?: string;
}) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const bag = await Baggage.findOne({ _id: input.baggageId, organizationId: input.organizationId }).session(session);
      if (!bag) return;
      if (!isAllowedBaggageTransition(bag.status, input.status)) {
        const error = new Error(`Baggage transition from ${bag.status} to ${input.status} is not allowed.`);
        error.name = 'InvalidBaggageTransitionError'; throw error;
      }
      const previousStatus = bag.status;
      bag.status = input.status as typeof bag.status;
      bag.exceptionCode = input.exceptionCode as typeof bag.exceptionCode;
      bag.updatedBy = new mongoose.Types.ObjectId(input.userId);
      bag.lastHandledAt = new Date();
      await bag.save({ session });
      await BaggageEvent.create([{
        organizationId: input.organizationId, baggageId: bag._id, operationId: bag.operationId,
        actorUserId: input.userId, eventType: 'status_changed', previousStatus,
        nextStatus: input.status, exceptionCode: input.exceptionCode, note: input.note,
      }], { session });
      updated = bag.toObject();
    });
    return updated;
  } finally { await session.endSession(); }
}

export async function reconcileFlightBaggage(organizationId: string, operationId: string) {
  const operation = await FlightOperation.findOne({ _id: operationId, organizationId }).select('_id flightId status updatedAt').lean();
  if (!operation) return null;
  const [bags, expectedBookings] = await Promise.all([
    Baggage.find({ organizationId, operationId }).select('_id status bagTag originAirportId destinationAirportId').lean(),
    Booking.find({ organizationId, flightId: operation.flightId, status: 'confirmed' }).select('_id passengerCount').lean(),
  ]);
  const expectedTickets = await Ticket.find({
    organizationId, flightId: operation.flightId, bookingId: { $in: expectedBookings.map((booking) => booking._id) }, status: 'issued',
  }).select('_id bookingId passengerIndex').lean();
  const expectedBagIds = new Set(expectedTickets.map((ticket) => String(ticket._id)));
  const linkedTicketIds = new Set(bags.filter((bag) => bag.status !== 'returned').map((bag) => String((bag as typeof bag & { ticketId?: mongoose.Types.ObjectId }).ticketId ?? '')));
  const missingAtOrigin = expectedTickets.filter((ticket) => !linkedTicketIds.has(String(ticket._id))).length;
  const notLoaded = bags.filter((bag) => ['accepted', 'screened', 'held', 'delayed'].includes(bag.status)).length;
  const unexpected = bags.filter((bag) => !bag.ticketId || !expectedBagIds.has(String(bag.ticketId))).length;
  const misrouted = bags.filter((bag) => bag.status === 'misrouted').length;
  const unresolvedExceptions = bags.filter((bag) => ['held', 'delayed', 'misrouted', 'lost'].includes(bag.status)).length;
  return {
    operationId, flightId: operation.flightId, evaluatedAt: new Date().toISOString(),
    criteria: 'Confirmed bookings with issued tickets are expected; returned bags are excluded from missing-at-origin comparison.',
    expectedCheckedBags: expectedTickets.length, recordedBags: bags.length, missingAtOrigin, notLoaded, unexpected, misrouted, unresolvedExceptions,
  };
}
