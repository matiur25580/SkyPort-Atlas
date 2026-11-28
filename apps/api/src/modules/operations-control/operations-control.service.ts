import { Baggage } from '../baggage/baggage.model.js';
import { CrewAssignment, CrewMember } from '../crew/crew.model.js';
import { FlightOperation } from '../flight-operations/flight-operation.model.js';
import { GroundTask, GroundTurnaround } from '../ground-operations/ground-operations.model.js';
import { AirportResource, GateAllocation } from '../airport-resources/airport-resource.model.js';

const activeFlightStatuses = ['scheduled', 'boarding', 'departed', 'in_air', 'delayed'];
const openTaskStatuses = ['pending', 'assigned', 'in_progress', 'blocked'];

export async function getOperationsOverview(organizationId: string, windowHours: number) {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + windowHours * 60 * 60 * 1000);
  const [
    totalOperations, activeOperations, delayedFlights, cancelledFlights,
    activeTurnarounds, disruptedTurnarounds, openTasks, blockedTasks, urgentTasks,
    baggageExceptions, activeCrewAssignments, activeCrewMembers,
    availableResources, maintenanceResources, activeAllocations, upcomingOperations,
  ] = await Promise.all([
    FlightOperation.countDocuments({ organizationId }),
    FlightOperation.countDocuments({ organizationId, status: { $in: activeFlightStatuses } }),
    FlightOperation.countDocuments({ organizationId, status: 'delayed' }),
    FlightOperation.countDocuments({ organizationId, status: 'cancelled' }),
    GroundTurnaround.countDocuments({ organizationId, status: { $in: ['planned', 'in_progress'] } }),
    GroundTurnaround.countDocuments({ organizationId, status: 'disrupted' }),
    GroundTask.countDocuments({ organizationId, status: { $in: openTaskStatuses } }),
    GroundTask.countDocuments({ organizationId, status: 'blocked' }),
    GroundTask.countDocuments({ organizationId, status: { $in: openTaskStatuses }, priority: 'urgent' }),
    Baggage.countDocuments({ organizationId, status: { $in: ['held', 'delayed', 'misrouted', 'lost'] } }),
    CrewAssignment.countDocuments({ organizationId, status: { $in: ['assigned', 'confirmed'] }, dutyEndAt: { $gt: now } }),
    CrewMember.countDocuments({ organizationId, status: 'active' }),
    AirportResource.countDocuments({ organizationId, status: 'available' }),
    AirportResource.countDocuments({ organizationId, status: 'maintenance' }),
    GateAllocation.countDocuments({ organizationId, status: { $in: ['planned', 'confirmed', 'active'] }, endAt: { $gt: now } }),
    FlightOperation.find({ organizationId, status: { $in: activeFlightStatuses } })
      .sort({ estimatedDepartureAt: 1 }).limit(50)
      .populate({ path: 'flightId', select: 'flightNumber scheduledDepartureAt dataClassification originAirportId destinationAirportId',
        populate: [
          { path: 'originAirportId', select: 'name iataCode' },
          { path: 'destinationAirportId', select: 'name iataCode' },
        ],
      }).lean(),
  ]);

  const upcomingFlights = upcomingOperations.map((operation) => {
    const flight = operation.flightId as unknown as {
      flightNumber: string; scheduledDepartureAt: Date; dataClassification: string;
      originAirportId: { name?: string; iataCode?: string } | null;
      destinationAirportId: { name?: string; iataCode?: string } | null;
    } | null;
    const departureAt = operation.estimatedDepartureAt ?? flight?.scheduledDepartureAt ?? null;
    return {
      operationId: operation._id.toString(),
      flightNumber: flight?.flightNumber ?? 'Reference unavailable',
      status: operation.status,
      departureAt,
      terminal: operation.terminal ?? null,
      gate: operation.gate ?? null,
      origin: flight?.originAirportId?.iataCode ?? flight?.originAirportId?.name ?? '—',
      destination: flight?.destinationAirportId?.iataCode ?? flight?.destinationAirportId?.name ?? '—',
      dataClassification: flight?.dataClassification ?? 'unavailable',
    };
  }).filter((flight) => flight.departureAt && flight.departureAt >= now && flight.departureAt <= windowEnd)
    .sort((a, b) => new Date(a.departureAt!).getTime() - new Date(b.departureAt!).getTime()).slice(0, 12);

  return {
    asOf: now.toISOString(),
    windowHours,
    metrics: {
      totalOperations, activeOperations, delayedFlights, cancelledFlights,
      activeTurnarounds, disruptedTurnarounds, openTasks, blockedTasks, urgentTasks,
      baggageExceptions, activeCrewAssignments, activeCrewMembers,
      availableResources, maintenanceResources, activeAllocations,
    },
    upcomingFlights,
    provenance: {
      source: 'tenant operational records stored in SkyPort Atlas',
      liveTelemetry: false,
      note: 'Counts and flight details reflect persisted operator-entered records and their stored reference data. They are not independently verified live airport or aircraft telemetry.',
    },
  };
}
