# Acts Guide specifications

This root `specs/` directory contains only Acts Guide product documentation and journals. EE2's upstream-owned `docs/` and renderer's test directory `renderer/specs/` are separate.

The authoritative project workflow, architecture, ownership boundaries, and verified commands are in `../../ee2-acts-guide/AGENTS.md`. Keep the roadmap under `specs/mvp-1.0.0/`, the user guide at `specs/USER_GUIDE.md`, and durable decisions and deferred work in the journals here. Preserve relative links when updating copied specifications.

Implementation belongs in the existing EE2 packages. Do not add a second application shell, companion transport, NDJSON dependency, or standalone user-data migration.
