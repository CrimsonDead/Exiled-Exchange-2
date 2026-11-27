# TODO

This file tracks deliberately deferred work discovered during specification audits or implementation. An entry does not authorize implementation: each task still requires its own approved specification.

## Entry format

Add entries with sequential IDs and English text. Link the source and any resulting specification. Mark an entry `done` only after the linked specification is complete and approved; retain it for traceability.

```text
## TODO-NNN — Short title
- Status: pending | blocked | in-progress | done
- Added: YYYY-MM-DD
- Source: specification or task path
- Specification: path or none
- Blocking: none | task/specification ID
- Description: required behavior and reason for deferral.
- Completion note: outcome and completion date, when done.
```

## TODO-001 — Prompt active-character detection

- **Status:** pending
- **Added:** 2026-11-26
- **Source:** docs/mvp-1.0.0/specs/done-004-manual-checklist-persistence-and-reset.md
- **Specification:** docs/mvp-1.0.0/specs/006-shared-log-reliability-and-character-identity.md
- **Blocking:** specification 006 requires verified real login/character-selection evidence
- **Description:** Replace or supplement the integrated baseline's infrequent `level-up`, `permanent-bonus`, and `player-death` detection with prompt identity from demonstrated log evidence. Preserve explicit unknown/read-only behavior and per-character isolation; never guess identity or use process memory.
- **Completion note:** pending

## TODO-002 — NDJSON export stops after relogin

- **Status:** pending
- **Added:** 2026-11-26
- **Source:** docs/mvp-1.0.0/specs/done-004-manual-checklist-persistence-and-reset.md
- **Specification:** docs/mvp-1.0.0/specs/006-shared-log-reliability-and-character-identity.md
- **Blocking:** none for the integrated guide; required only for a reproduced shared consumer/export defect
- **Description:** Reproduce and diagnose the reported EE2 export failure across game relogin. Trace watcher, reader, parser, renderer, and writer lifecycle before naming a cause. The integrated guide uses in-process events, so NDJSON is not its runtime dependency. Apply only a minimal approved root-cause fix with regression tests for XP Tracker and export.
- **Completion note:** pending

## TODO-003 — Investigate EE2 Leveling tab

- **Status:** done
- **Added:** 2026-11-26
- **Source:** docs/mvp-1.0.0/specs/done-004-manual-checklist-persistence-and-reset.md
- **Specification:** none; completed as architecture research
- **Blocking:** none
- **Description:** Investigate the Leveling tab and its data sources, integration points, and reusable behavior.
- **Completion note:** Completed 2026-11-27. Leveling configures client-log reading and the XP Tracker widget. Widget registration is explicit; settings are manually integrated; `useClientLog()` is the shared parser/state and NDJSON producer. This research and the user's product requirements led to SOL-010 and the fork migration roadmap.

## TODO-004 — Main-process store tests

- **Status:** pending
- **Added:** 2026-11-27
- **Source:** docs/mvp-1.0.0/specs/done-005-ee2-fork-migration.md
- **Specification:** none
- **Blocking:** none for specification 005
- **Description:** Add automated main-process persistence tests when the main package gains a test runner. The user explicitly deferred them for this baseline rather than adding a dependency.
- **Completion note:** pending

## TODO-005 — Client-log restart with unchanged path

- **Status:** pending
- **Added:** 2026-11-27
- **Source:** docs/mvp-1.0.0/specs/done-005-ee2-fork-migration.md audit
- **Specification:** docs/mvp-1.0.0/specs/006-shared-log-reliability-and-character-identity.md
- **Blocking:** none for the integrated baseline
- **Description:** Reproduce and diagnose `GameLogWatcher.restart` failing to resume after disabling and re-enabling log reading with the same path. This upstream lifecycle defect is outside specification 005.
- **Completion note:** pending
