# Local Development

Requirements: Node.js 22+, npm 10+, Docker Compose v2.

```bash
cp .env.example .env
docker compose up -d mongo redis
npm install
npm run dev
```

Web: http://localhost:5173. API: http://localhost:4000. Health: http://localhost:4000/api/v1/health.

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run format:check
```

Use `docker compose down -v` only when intentionally deleting local database/cache volumes.
