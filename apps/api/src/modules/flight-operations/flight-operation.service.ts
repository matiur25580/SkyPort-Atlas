import mongoose from 'mongoose';
import { Flight } from '../flights/flight.model.js';
import { recordAudit } from '../identity/identity.service.js';
import { FlightOperation } from './flight-operation.model.js';
import { FlightOperationEvent } from './flight-operation-event.model.js';
import { canTransitionFlightStatus, type FlightOperationalStatus } from './flight-operation.rules.js';
import type { OperationListQuery } from './flight-operation.validation.js';

type RequestMeta = { ip?: string; userAgent?: string };
const flightSummary = 'flightNumber airlineId originAirportId destinationAirportId scheduledDepartureAt scheduledArrivalAt status dataClassification';
function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}
export async function listFlightOperations(organizationId: string, query: OperationListQuery) {
  const filter: Record<string, unknown> = { organizationId };
  if (query.status) filter.operationalStatus = query.status;
  if (query.search) {
    const matchingFlights = await Flight.find({ flightNumber: new RegExp(query.search, 'i') }).select('_id').limit(5000).lean();
    filter.flightId = { $in: matchingFlights.map(flight => flight._id) };
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    FlightOperation.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit)
      .populate({ path: 'flightId', select: flightSummary, populate: [
        { path: 'airlineId', select: 'name iataCode' },
        { path: 'originAirportId', select: 'name iataCode municipality countryCode' },
        { path: 'destinationAirportId', select: 'name iataCode municipality countryCode' },
      ] }).lean(),
    FlightOperation.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
export async function getFlightOperation(organizationId: string, operationId: string) {
  return FlightOperation.findOne({ _id: operationId, organizationId })
    .populate({ path: 'flightId', select: flightSummary, populate: [
      { path: 'airlineId', select: 'name iataCode' },
      { path: 'originAirportId', select: 'name iataCode municipality countryCode' },
      { path: 'destinationAirportId', select: 'name iataCode municipality countryCode' },
    ] }).lean();
}
export async function listFlightOperationEvents(organizationId: string, operationId: string) {
  const operation = await FlightOperation.findOne({ _id: operationId, organizationId }).select('_id').lean();
  if (!operation) return null;
  return FlightOperationEvent.find({ organizationId, operationId }).sort({ occurredAt: 1, recordedAt: 1 }).lean();
}
export async function createFlightOperation(organizationId: string, userId: string, flightId: string, meta: RequestMeta) {
  const flight = await Flight.findById(flightId).select('_id status').lean();
  if (!flight) return { kind: 'not-found' as const };
  try {
    const operation = await FlightOperation.create({
      organizationId, flightId, operationalStatus: flight.status,
      statusSource: 'inherited-reference', lastUpdatedByUserId: userId,
    });
    await FlightOperationEvent.create({
      organizationId, operationId: operation._id, flightId, actorUserId: userId,
      nextStatus: flight.status, source: 'inherited-reference',
      reason: 'Initial status inherited from the shared flight schedule.', occurredAt: new Date(),
    });
    await recordAudit('flight_operation.created', meta, userId, organizationId, 'FlightOperation', operation.id);
    return { kind: 'created' as const, operation: await getFlightOperation(organizationId, operation.id) };
  } catch (error) {
    if (isDuplicateKey(error)) return { kind: 'duplicate' as const };
    throw error;
  }
}
export async function transitionFlightOperation(
  organizationId: string, userId: string, operationId: string,
  nextStatus: FlightOperationalStatus, reason: string | undefined, occurredAt: Date | undefined, meta: RequestMeta,
) {
  const operation = await FlightOperation.findOne({ _id: operationId, organizationId });
  if (!operation) return { kind: 'not-found' as const };
  const previousStatus = operation.operationalStatus as FlightOperationalStatus;
  if (!canTransitionFlightStatus(previousStatus, nextStatus)) return { kind: 'invalid-transition' as const, previousStatus };
  operation.operationalStatus = nextStatus;
  operation.statusSource = 'operator-entered';
  operation.lastUpdatedByUserId = new mongoose.Types.ObjectId(userId);
  if (nextStatus === 'delayed') operation.delayReason = reason;
  if (nextStatus === 'cancelled') operation.cancellationReason = reason;
  if (nextStatus === 'departed' && !operation.actualDepartureAt) operation.actualDepartureAt = occurredAt ?? new Date();
  if (nextStatus === 'landed' && !operation.actualArrivalAt) operation.actualArrivalAt = occurredAt ?? new Date();
  try {
    await operation.save();
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError) return { kind: 'conflict' as const };
    throw error;
  }
  await FlightOperationEvent.create({
    organizationId, operationId: operation._id, flightId: operation.flightId, actorUserId: userId,
    previousStatus, nextStatus, source: 'operator-entered', reason,
    occurredAt: occurredAt ?? new Date(),
  });
  await recordAudit('flight_operation.status_changed', meta, userId, organizationId, 'FlightOperation', operation.id);
  return { kind: 'updated' as const, operation: await getFlightOperation(organizationId, operation.id) };
}
export async function updateFlightOperationDetails(
  organizationId: string, userId: string, operationId: string,
  details: { terminal?: string; gate?: string; estimatedDepartureAt?: Date; estimatedArrivalAt?: Date; operationalNote?: string },
  meta: RequestMeta,
) {
  const operation = await FlightOperation.findOne({ _id: operationId, organizationId });
  if (!operation) return { kind: 'not-found' as const };
  const estimatedDepartureAt = details.estimatedDepartureAt ?? operation.estimatedDepartureAt;
  const estimatedArrivalAt = details.estimatedArrivalAt ?? operation.estimatedArrivalAt;
  if (estimatedDepartureAt && estimatedArrivalAt && estimatedArrivalAt <= estimatedDepartureAt) return { kind: 'invalid-details' as const };
  Object.assign(operation, details);
  operation.lastUpdatedByUserId = new mongoose.Types.ObjectId(userId);
  try {
    await operation.save();
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError) return { kind: 'conflict' as const };
    throw error;
  }
  await recordAudit('flight_operation.details_updated', meta, userId, organizationId, 'FlightOperation', operation.id);
  return { kind: 'updated' as const, operation: await getFlightOperation(organizationId, operation.id) };
}
