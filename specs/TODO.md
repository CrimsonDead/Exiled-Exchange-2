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

- **Status:** done
- **Added:** 2026-11-26
- **Source:** docs/mvp-1.0.0/specs/done-004-manual-checklist-persistence-and-reset.md
- **Specification:** docs/mvp-1.0.0/specs/done-006-prompt-character-identity.md
- **Blocking:** none
- **Description:** Replace or supplement the integrated baseline's infrequent `level-up`, `permanent-bonus`, and `player-death` detection with prompt identity from demonstrated log evidence. Preserve explicit unknown/read-only behavior and per-character isolation; never guess identity or use process memory.
- **Completion note:** Completed 2026-11-27. A single local-chat identity message with an exact-match UUID identifies the real character name promptly. The user confirmed character identification and switching with no repeated messages between zones.

## TODO-002 — NDJSON export stops after relogin

- **Status:** pending
- **Added:** 2026-11-26
- **Source:** docs/mvp-1.0.0/specs/done-004-manual-checklist-persistence-and-reset.md
- **Specification:** none; deferred from specification 006 on 2026-11-27
- **Blocking:** a concrete reproducible case supplied by the user
- **Description:** Reproduce and diagnose the reported EE2 export failure across game relogin only after a concrete case is encountered. Trace watcher, reader, parser, renderer, and writer lifecycle before naming a cause. The integrated guide uses in-process events, so NDJSON is not its runtime dependency. Apply only a minimal approved root-cause fix with regression tests for XP Tracker and export.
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
- **Specification:** none; deferred from specification 006 on 2026-11-27
- **Blocking:** a concrete reproducible case supplied by the user
- **Description:** Reproduce and diagnose `GameLogWatcher.restart` failing to resume after disabling and re-enabling log reading with the same path only after a concrete case is encountered. This upstream lifecycle defect is outside specifications 005 and 006.
- **Completion note:** pending

## TODO-006 — Full campaign client-log fixture test

- **Status:** pending
- **Added:** 2026-11-27
- **Source:** docs/mvp-1.0.0/specs/done-006-prompt-character-identity.md
- **Specification:** none
- **Blocking:** none for specification 006
- **Description:** Investigate `specs/web/client-log.test.ts > Should parse full campaign client log`, whose `expect(Host.sendEvent).toHaveBeenCalled()` assertion fails. The failure was reproduced before the specification 006 changes and is unrelated to its character-identity behavior. The other 536 tests passed and 2 were skipped.
- **Completion note:** pending

## TODO-007 — Russian zone titles for the initial guide

- **Status:** pending
- **Added:** 2026-12-02
- **Source:** specs/mvp-1.0.0/specs/done-011-single-file-acts-content.md
- **Specification:** none
- **Blocking:** none for specification 011
- **Description:** The initial guide content (acts 1–4, from specs/mvp-1.0.0/content/source/) has English location names only. Add the Russian `ru` title to each zone once the Russian names are known. Until then the widget shows the English title. Do not guess Russian names.
- **Completion note:** pending

## TODO-008 — Translation of guide text

- **Status:** pending
- **Added:** 2026-12-02
- **Source:** specs/mvp-1.0.0/specs/done-011-single-file-acts-content.md
- **Specification:** none
- **Blocking:** none for specification 011
- **Description:** Guide body text (act titles, visit titles, items, and notes) stays in Russian source text in schema 3. Decide how and when to add translations, and whether the language switch should display them, in a later specification.
- **Completion note:** pending

## TODO-009 — Unassigned log IDs and travel aliases

- **Status:** closed; not tracked
- **Added:** 2026-12-02
- **Closed:** 2026-12-03
- **Source:** specs/mvp-1.0.0/specs/done-011-single-file-acts-content.md
- **Specification:** specs/mvp-1.0.0/specs/done-011-single-file-acts-content.md
- **Blocking:** none
- **Description:** Log IDs `Sanctum_1_Foyer_1`, `G3_10`, `G3_10_Airlock`, `G4_13`, `IncursionHub`, and `HideoutShrine` have no separate table row (or are outside the acts), so they are not mapped. This is the user's decision. Revisit only if the content gains rows for these locations.
- **Completion note:** Decided by the user on 2026-12-03; not tracked further.
