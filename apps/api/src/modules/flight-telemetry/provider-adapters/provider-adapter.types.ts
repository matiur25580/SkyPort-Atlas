import type { z } from 'zod';
import type { providerObservationSchema } from './provider-adapter.validation.js';

export type ProviderObservation = z.infer<typeof providerObservationSchema>;
export type ProviderAdapterContext = {
  organizationId: string;
  operationId: string;
  correlationId: string;
};
export type ProviderAdapterResult = {
  provider: string;
  fetchedAt: Date;
  observations: ProviderObservation[];
  cursor?: string;
};
export interface FlightPositionProviderAdapter {
  readonly providerId: string;
  fetchObservations(context: ProviderAdapterContext): Promise<ProviderAdapterResult>;
}
