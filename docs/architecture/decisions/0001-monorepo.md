# ADR 0001: TypeScript Monorepo

- **Status:** Accepted
- **Decision:** Keep the web app, API, and shared contracts in one npm-workspaces repository.
- **Context:** Shared API contracts and coordinated tooling are needed while retaining independent application boundaries.
- **Consequences:** One lockfile and consistent tooling simplify setup; CI builds workspaces in dependency order. Applications remain independently deployable.
