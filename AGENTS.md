# MinBack Agent Guide

## Documentation entry points

- Start with [docs/README.md](docs/README.md) to find the current product, engineering, operations and work-log documents.
- Read [docs/brief.md](docs/brief.md) for product behavior and domain terms, and [docs/engineering.md](docs/engineering.md) for implementation rules.

Use [docs/CHANGELOG.md](docs/CHANGELOG.md) to record completed work and exact verification results.

## Updating documentation

- Update the brief when product behavior or an API contract changes.
- Keep product rules and domain definitions in the brief; put engineering rules in `docs/engineering.md`.
- Append completed work to the changelog with commands and observed results exactly.
- Avoid copying an existing rule into another document; link to its owner instead.
- If a product or API design decision is missing from the brief and contracts, resolve it before implementation rather than choosing silently.

## Local Supabase integration tests

- `npm run test:health` checks the local Supabase services and demo Teacher accounts without resetting data.
- `npm run test:integration` runs the API integration suite against local Supabase.
- `npm run test:setup` resets the local database and verifies the demo accounts. Use it for a fresh clone, after `supabase stop`, after seed/migration changes, or when local DB state is uncertain. It removes local test data.

If health fails, run `npm run test:setup` before integration tests.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
