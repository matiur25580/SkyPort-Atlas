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
  | 'airports:read' | 'staff:read' | 'bookings:read' | 'bookings:create' | 'bookings:cancel' | 'bookings:manage' | 'tickets:read' | 'profile:read';
export type AuthenticatedUser = { id: string; email: string; displayName: string };
export type OrganizationSummary = { id: string; name: string; slug: string; status: string };
export type OrganizationMembershipSummary = { organization: OrganizationSummary; role: OrganizationRole };

export type BookingStatus='held'|'confirmed'|'cancelled'|'expired';
export type BookingPassengerInput={fullName:string;email:string};
export type BookingSummary={id:string;bookingReference:string;flightId:string;passengerCount:number;status:BookingStatus;holdExpiresAt:string;createdAt:string};
export type SeatInventorySummary={flightId:string;capacity:number;availableSeats:number;heldSeats:number;confirmedSeats:number};
export type IssuedTicket={ticketNumber:string;bookingId:string;flightId:string;passengerIndex:number;status:'issued'|'void';issuedAt:string};