import mongoose from 'mongoose';
import { Flight } from '../flights/flight.model.js';
import { FlightOperation } from './flight-operation.model.js';
import { FlightOperationEvent } from './flight-operation-event.model.js';

const transitions: Record<string, readonly string[]> = {
  scheduled: ['boarding', 'delayed', 'cancelled'],
  boarding: ['departed', 'delayed', 'cancelled'],
  departed: ['in_air'],
  in_air: ['landed'],
  delayed: ['boarding', 'departed', 'cancelled'],
  landed: [],
  cancelled: [],
};

export function isAllowedOperationTransition(from: string, to: string): boolean {
  return transitions[from]?.includes(to) ?? false;
}

export async function createFlightOperation(input: {
  organizationId: string; userId: string; flightId: string; terminal?: string; gate?: string; operationalNote?: string;
}) {
  const flight = await Flight.findById(input.flightId).select('_id');
  if (!flight) return null;
  const operation = await FlightOperation.create({
    organizationId: input.organizationId, flightId: input.flightId, createdBy: input.userId,
    updatedBy: input.userId, status: 'scheduled', terminal: input.terminal, gate: input.gate,
    operationalNote: input.operationalNote,
  });
  await FlightOperationEvent.create({
    organizationId: input.organizationId, operationId: operation._id, flightId: input.flightId,
    actorUserId: input.userId, eventType: 'created', nextStatus: 'scheduled',
  });
  return operation;
}

export async function listFlightOperations(organizationId: string, query: { status?: string; page: number; limit: number }) {
  const filter: Record<string, unknown> = { organizationId };
  if (query.status) filter.status = query.status;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    FlightOperation.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit)
      .populate({ path: 'flightId', populate: [{ path: 'airlineId', select: 'name iataCode' }, { path: 'originAirportId', select: 'name iataCode' }, { path: 'destinationAirportId', select: 'name iataCode' }] }).lean(),
    FlightOperation.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function changeFlightOperationStatus(input: {
  organizationId: string; userId: string; operationId: string; status: string; note?: string;
}) {
  const session = await mongoose.startSession();
  try {
    let updated: unknown = null;
    await session.withTransaction(async () => {
      const operation = await FlightOperation.findOne({ _id: input.operationId, organizationId: input.organizationId }).session(session);
      if (!operation) return;
      if (!isAllowedOperationTransition(operation.status, input.status)) {
        const error = new Error(`Status transition from ${operation.status} to ${input.status} is not allowed.`);
        error.name = 'InvalidStatusTransitionError';
        throw error;
      }
      const previousStatus = operation.status;
      operation.status = input.status as typeof operation.status;
      operation.updatedBy = new mongoose.Types.ObjectId(input.userId);
      await operation.save({ session });
      await FlightOperationEvent.create([{
        organizationId: input.organizationId, operationId: operation._id, flightId: operation.flightId,
        actorUserId: input.userId, eventType: 'status_changed', previousStatus,
        nextStatus: input.status, note: input.note,
      }], { session });
      updated = operation.toObject();
    });
    return updated;
  } finally {
    await session.endSession();
  }
}

export async function getFlightOperationEvents(organizationId: string, operationId: string) {
  return FlightOperationEvent.find({ organizationId, operationId }).sort({ occurredAt: 1 }).lean();
}
