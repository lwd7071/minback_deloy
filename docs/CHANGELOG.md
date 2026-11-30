# MinBack work log

Append one entry for each meaningful completed change. Include the date, outcome, affected areas, exact verification commands/results, and any remaining follow-up. Keep product rules in `brief.md` and engineering rules in `engineering.md` rather than duplicating them here.

## 2026-11-30 — Integration regression cleanup

- Corrected roster import expectations: MSSV and full name are required; email is optional and derived from MSSV when absent.
- Aligned Student integration coverage with Google OAuth activation and the server-side `StudentSession`/Results boundary. The provider callback itself was not exercised against Google.
- Root causes addressed included assumptions about shared seed row counts, fixture cleanup registered after assertions, and assertions that no longer matched API status/date/email normalization behavior.
- Verification recorded at the time: `npm run test:setup`; `npm run test:integration` — 12 files, 79/79 passed; `npm run test:health` and `npm run typecheck` passed; `npm run lint` had no errors and 5 existing warnings.
- Follow-up: real Google OAuth provider callback coverage was not included. Current performance release checks are tracked in [PERFORMANCE-HARDENING.md](PERFORMANCE-HARDENING.md).

## New entry template

### YYYY-MM-DD — Short outcome

- Changed: <behavior or result> (`<main paths>`).
- Verification: `<command>` — <exact result>.
- Follow-up: <remaining item or “None”>.
