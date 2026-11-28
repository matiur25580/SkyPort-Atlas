export type ApiSuccess<T> = { success: true; data: T; meta?: { requestId?: string } };
export type ApiFailure = { success: false; error: { code: string; message: string; details?: unknown }; meta?: { requestId?: string } };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
export type AirportCode = { iata: string; icao: string };
export type InternationalFlightStatus = 'scheduled' | 'boarding' | 'departed' | 'in_air' | 'landed' | 'delayed' | 'cancelled';
export type AviationDataClassification = 'provider-sourced' | 'operator-entered' | 'seeded' | 'simulated';
export type FlightScheduleSummary = {
  id: string;
  flightNumber: string;
  status: InternationalFlightStatus;
  scheduledDepartureAt: string;
  scheduledArrivalAt: string;
  dataClassification: AviationDataClassification;
};
export type OrganizationRole = 'org_admin' | 'airline_ops' | 'airport_ops' | 'passenger';
export type OrganizationPermission =
  | 'organization:read' | 'members:read' | 'members:manage'
  | 'flights:read' | 'flights:write' | 'flights:status:update'
  | 'airports:read' | 'staff:read' | 'bookings:read' | 'profile:read';
export type AuthenticatedUser = { id: string; email: string; displayName: string };
export type OrganizationSummary = { id: string; name: string; slug: string; status: string };
export type OrganizationMembershipSummary = { organization: OrganizationSummary; role: OrganizationRole };

export type FlightOperationStatus = InternationalFlightStatus;
export type FlightOperationStatusSource = 'inherited-reference' | 'operator-entered';
export type FlightOperationSummary = {
  id: string;
  flightId: string;
  organizationId: string;
  operationalStatus: FlightOperationStatus;
  statusSource: FlightOperationStatusSource;
  terminal?: string;
  gate?: string;
  estimatedDepartureAt?: string;
  estimatedArrivalAt?: string;
  actualDepartureAt?: string;
  actualArrivalAt?: string;
  delayReason?: string;
  cancellationReason?: string;
  updatedAt: string;
};
export type FlightOperationEventSummary = {
  id: string;
  operationId: string;
  flightId: string;
  actorUserId: string;
  previousStatus?: FlightOperationStatus;
  nextStatus: FlightOperationStatus;
  source: FlightOperationStatusSource;
  reason?: string;
  occurredAt: string;
  recordedAt: string;
};
