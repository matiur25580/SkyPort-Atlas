import type { Permission, OrganizationRole } from '../modules/identity/identity.types.js';

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; sessionId: string };
      tenant?: { organizationId: string; userId: string; role: OrganizationRole; permissions: readonly Permission[] };
    }
  }
}
export {};
