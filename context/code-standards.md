# Code Standards

## General
- Keep modules small and single-purpose. Fix root causes; don't layer workarounds.
- Keep safety-critical logic (triage, ranking, claim checks, SMS codec, crash detector) as pure functions in `packages/shared` or `services/geo`, with unit tests.
- Label simulated data explicitly in both the data (`is_simulated`) and the UI.

## TypeScript
- Use strict mode. Avoid `any`.
- Validate all external input (HTTP bodies, socket payloads, LLM output, SMS) with zod at the boundary.
- Shared domain types live in `packages/shared`.

## Next.js
- Default to server components. Add `"use client"` only for interactive views (maps, sockets, voice).
- The web app has no business logic. It calls `services/api`.

## Python
- Manage dependencies with uv (`pyproject.toml` per service).
- Type hints and pydantic models at API boundaries. Tests use pytest.

## Styling
- Use the tokens from `ui-context.md` through CSS variables. Avoid raw hex values in components, except in the token file and the map paint layers.

## API
- Validate input before any logic runs. Responses use the shape `{ ok: true, data } | { ok: false, error }`.
- Mutations are idempotent: keyed by the incident ULID or a request ID.
- Every mutation appends an `incident_events` row.

## Data and Storage
- Use SQL migrations in `db/migrations`, applied in order by `npm run db:migrate`. Seed with `npm run db:seed`.
- `incident_events` is append-only.

## File Organization
- `apps/*`: user-facing apps
- `services/*`: backend services
- `packages/shared`: shared TS domain logic
- `db/`, `data/`, `scripts/`, `tests/e2e/`
