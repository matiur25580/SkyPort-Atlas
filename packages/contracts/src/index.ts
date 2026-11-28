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
