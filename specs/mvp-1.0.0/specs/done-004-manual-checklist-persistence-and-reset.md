# 004 — Manual checklist persistence and reset

- **Status:** done
- **Created:** 2026-11-26
- **Approved:** 2026-11-26
- **Completed:** 2026-11-26
- **MVP stage:** 4

## 1. Summary

Make every guide checklist item manually completable and persist progress by automatically detected character, one active session per character, and stable guide ID. Progress must survive application restarts without leaking between characters. Deliberate, confirmed reset actions must clear either the current guide or the character's entire active session.

EE2 `load-zone` events do not contain a character name. The application will therefore detect the active character only from newly appended `level-up`, `permanent-bonus`, and `player-death` events with a valid `charName`. Until then, guides remain readable but checklist editing is disabled.

## 2. Functional description and scope

The user can:

- check and uncheck every checklist item through an accessible native checkbox;
- see the active character name when a new supported EE2 event identifies one;
- have progress saved automatically and restored after restarting the companion;
- switch characters automatically when the newest valid character-bearing event names a different character, with each character retaining independent progress;
- continue using one active session per character across companion and game restarts, without automatic session creation on `game-start`;
- reset the current guide for the active character after confirmation, affecting no other character;
- reset all guides in the active character's current session after confirmation, affecting no other character;
- keep browsing guides while no character is known, while checklist controls remain disabled and no previous character's checkmarks are presented as current;
- continue manual checklist editing during temporary NDJSON stale/disconnected states when a character remains known;
- see a nonfatal error if saved progress is damaged or cannot be read/written, without losing bundled guides or integration settings.

Character detection starts at the current end of the NDJSON file, like zone detection. Existing history is not replayed. A source change, truncation, replacement, deletion, or recreation clears the active character as well as the current zone until a new supported character event arrives. A temporary read failure alone does not clear the character.

Among newly read character events, the greatest `ts` wins; equal timestamps use later file order. An event older than the currently applied character event is ignored. Character ordering is independent of zone ordering. Repeating the same character name does not reset or duplicate progress. Only `level-up`, `permanent-bonus`, and `player-death` can identify a character in this stage; `skill-point` has no `charName` and must not be used.

Resetting a session clears all of that character's guide progress and starts the character's active session again with empty progress. It does not create an archived session or change the character name. No session history or session selector is added.

A damaged or unreadable progress file disables all checklist mutations, including normal guide and session resets, rather than being silently replaced. In the healthy state those resets remain scoped to the active character. Because a damaged file cannot be modified safely by character, its explicit recovery action is a separately confirmed **Reset saved progress** operation that clears all saved checklist data for all characters; the UI must state this scope before confirmation. The damaged file is not overwritten before that explicit action.

### Functional non-goals

- No automatic checklist completion, automatic-rule configuration, or manual/automatic completion-source distinction beyond reserving no such rule behavior.
- No character detection from existing NDJSON history, fuzzy zone data, account names, process inspection, or game memory.
- No manual character entry, profile manager, archived sessions, league detection, or new session per game launch.
- No progress import/export, cloud synchronization, multi-device behavior, or migration of guide content.
- No diagrams, overlay, hotkeys, click-through, or new dependencies.

## 3. Technical description and scope

### Existing entities to reuse

- `src/main/main.ts`: Electron lifecycle, IPC registration, guide loading, and window delivery.
- `src/main/ndjsonWatcher.ts`: bounded incremental reading, validation, ordering, lifecycle invalidation, and health handling.
- `src/main/zoneIntegration.ts`: watcher lifetime, source changes, current-zone snapshots, and renderer publication.
- `src/main/guideLoader.ts`: validated stable guide and item IDs used to authorize checklist mutations.
- `src/preload/preload.ts`: narrow typed `contextBridge` API.
- `src/shared/contracts.ts`: guide, integration, and companion API contracts.
- `src/renderer/App.vue`: guide presentation and integration-state handling.
- `config/guides/act-01.json`: stable guide and item IDs; no content change is required.
- `tests/ndjsonWatcher.test.ts` and `tests/integrationSettings.test.ts`: existing main-process test patterns.
- `SOLUTIONS.md` entries `SOL-002`, `SOL-003`, and `SOL-004`.

### Existing entities to modify

- `src/main/ndjsonWatcher.ts`: parse and validate supported character-bearing events, maintain independent character timestamp ordering, and clear character state on lifecycle invalidation without weakening existing zone behavior.
- `src/main/zoneIntegration.ts`: expose active-character changes in integration state and clear the character whenever the source or file lifecycle invalidates event-derived identity.
- `src/main/main.ts`: initialize checklist persistence, authorize item IDs against the loaded guide, register narrow mutation/reset IPC handlers, and publish checklist snapshots.
- `src/preload/preload.ts`: expose checklist snapshot/subscription, item mutation, and the three explicit reset operations only.
- `src/shared/contracts.ts`: add active-character metadata, checklist status/snapshot DTOs, and narrow operation inputs/results.
- `src/renderer/App.vue`: render enabled/disabled checkboxes, active-character/status/error feedback, and confirmed current-guide/session reset controls; handle damaged-state recovery separately.
- `docs/USER_GUIDE.md`: document character detection, read-only unknown-character behavior, persistence, reset scopes, failure recovery, and mutable-data removal.
- `docs/mvp-1.0.0/MVP.md`: link and track this specification.
- `AGENTS.md`: update only if documented behavior or source layout actually changes.

### New entities to create

- `src/main/checklistStore.ts`: validated, serialized, atomic persistence of checklist state in `checklist.json` under Electron's `userData` directory, plus focused pure state operations if useful.
- `tests/checklistStore.test.ts`: persistence, validation, identity isolation, reset, and failure tests using anonymized temporary directories.
- Focused additions to existing watcher/integration tests for character detection and invalidation; no general test framework or fixtures beyond existing Vitest patterns.

### Architectural approach

- Store one JSON document with `schemaVersion: 1` and character entries keyed by exact, trimmed, case-sensitive `charName`. Each character has guide entries keyed by stable guide ID and completed stable item IDs. The single active session is a semantic part of the identity, not a user-managed profile or timestamp-derived ID. Unknown compatible optional fields are ignored; malformed required data is rejected.
- Validate persisted JSON at runtime. Reject unsupported versions, invalid containers, empty character/guide/item IDs, duplicate completions, and wrong value types with actionable errors. Do not modify bundled `config/`, EE2 configuration, or NDJSON files.
- Persist mutations with a temporary file in the same directory followed by rename, and serialize writes so rapid checkbox actions cannot overwrite one another. Update the published state only after the write succeeds. A failed write leaves the prior completion state intact and puts checklist mutation into a visible error state rather than claiming success.
- Main owns the authoritative active character and checklist state. The renderer requests mutations only for the loaded guide and item; main rejects empty IDs, IDs absent from that guide, requests without an active character, and requests while persistence is unavailable. No generic filesystem or arbitrary IPC access is exposed.
- Extend watcher parsing with a separate character-event path. Require the standard finite `ts`/`ms` fields, the exact supported event type, and a string `charName` that is nonempty after trimming; trim the name and ignore whitespace-only values. Tolerate additional fields and unrelated events. Apply newest/tie/older-event rules independently from zone events. Reset both event-derived identities on source or file lifecycle changes, but not on transient read errors.
- A checklist snapshot is either waiting for a character, ready with exact character name and completed item IDs for the current guide, or in an error state with an actionable message. Guide navigation does not change identity. A character switch loads only that character and guide's completion set, with stale asynchronous responses ignored after a newer switch/reset.
- Use native checkbox inputs with associated item text, disabled states that explain why editing is unavailable, and visible save/error feedback. Confirmation text names the active character and reset scope. Canceling confirmation performs no IPC mutation.
- Preserve current BrowserWindow isolation and sandbox settings, bounded NDJSON diagnostics, existing connection states, and manual guide browsing. No new runtime or development dependency is needed.

## 4. Work plan

1. Extend NDJSON character-event parsing, ordering, lifecycle invalidation, and focused watcher tests while preserving zone behavior.
2. Implement and test the validated checklist store, atomic serialized writes, character/guide isolation, item mutations, and scoped resets.
3. Coordinate active character and checklist snapshots in main; add narrow validated IPC and preload contracts.
4. Add accessible checkboxes, status/error states, and confirmed guide/session/damaged-file reset actions to the Vue UI.
5. Update the user guide and roadmap; run typecheck, ESLint, Prettier check, Vitest, production build, and portable packaging.
6. Exercise development and copied portable behavior with disposable character events and progress directories, including restart, character switching, resets, and damaged state.
7. Review changed code with `ponytail-review`, apply in-scope findings, and complete the verification report for user approval.

## 5. Acceptance criteria

- [x] Every checklist item can be checked and unchecked with an accessible checkbox when a character is active and persistence is healthy.
- [x] Progress is stored separately from bundled content and integration settings and restores after application restart.
- [x] New valid supported events identify the active character; character changes select independent progress, while repeated and older events do not reset or misapply it.
- [x] Before character detection, the guide is readable but editing is disabled and no other character's completion state is shown.
- [x] Source changes and file truncation/replacement/deletion/recreation clear active-character identity; temporary read failures do not, and known-character manual editing remains available while stale/disconnected.
- [x] Current-guide reset clears only that guide for the active character; session reset clears all guides only for that character; both require confirmation and cancellation changes nothing.
- [x] Damaged/unreadable progress never causes silent data loss or a false successful mutation. Editing is blocked, bundled guides remain usable, and only the explicitly confirmed all-progress recovery clears damaged saved data.
- [x] Invalid IPC identities/items and failed writes are rejected visibly without corrupting prior state or integration settings.
- [x] The copied portable application persists and isolates progress without Node, npm, EE2 sources, a development server, or build-machine paths.
- [x] Typecheck, lint, format check, tests, production build, and portable packaging pass.

## 6. Automated tests

- **Watcher (Vitest):** each supported character event, missing/wrong-type `charName`, unknown fields, unrelated events, greatest timestamp, file-order ties, delayed older events, same-character repetition, independent zone/character ordering, and lifecycle invalidation.
- **Store (Vitest):** missing file defaults to empty state; round-trip completion/uncompletion; restart restoration; character and guide isolation; scoped resets; malformed JSON; unsupported schema; invalid IDs/containers; unknown optional fields; and duplicate/invalid completions.
- **Persistence failures (Vitest):** read/write errors are surfaced, failed mutations do not publish success, prior valid state remains intact, and damaged data is not overwritten without explicit recovery.
- **Mutation coordination (Vitest or focused main-service tests):** unknown guide/item IDs, missing active character, character-switch race, rapid serialized mutations, and stale response suppression. Reset cancellation is verified manually at the UI boundary.
- **Toolchain checks:** strict typecheck, ESLint, Prettier, production build, and electron-builder packaging.
- **Artifact checks:** launch the copied portable executable and exercise real renderer interactions and persisted files using disposable data outside the repository.

## 7. Manual user-validation scenarios

### Scenario 1 — Automatic character and restart

- **Preconditions:** A disposable NDJSON source is selected and no character is currently known.
- **Actions:** Confirm checkboxes are disabled; append a valid `level-up` with a fixture character name; complete and uncomplete items; restart the companion; append a new event for the same character.
- **Expected:** The character appears only after the new event, mutations work, saved progress restores for that character, and startup before identification remains read-only without displaying stale checkmarks.

### Scenario 2 — Character isolation and lifecycle

- **Preconditions:** Two fixture characters have different saved progress.
- **Actions:** Switch between them using new supported events with ordered and older timestamps; then truncate or replace the NDJSON file and identify one character again.
- **Expected:** The newest valid character wins, older events do not switch back, each character retains independent progress, lifecycle changes temporarily return to read-only unknown-character state, and identification restores the correct progress.

### Scenario 3 — Confirmed reset scopes

- **Preconditions:** Two characters have progress in at least one guide.
- **Actions:** Cancel and then confirm current-guide reset; repeat for session reset; inspect the other character.
- **Expected:** Cancellation changes nothing, guide reset affects only the active character/guide, session reset clears all guides only for the active character, and the other character is unchanged.

### Scenario 4 — Persistence damage and failure

- **Preconditions:** A disposable copy of the user-data directory contains valid progress.
- **Actions:** Damage `checklist.json`, restart, attempt checklist actions, cancel and then confirm damaged-state recovery; separately simulate a write failure where practical.
- **Expected:** Guides remain readable, editing is blocked with an actionable error, damage is not silently overwritten, recovery warns that all saved checklist data will be cleared, and failed writes never appear successful.

### Scenario 5 — Copied portable artifact

- **Preconditions:** Packaging has completed and development servers are stopped.
- **Actions:** Copy only the portable executable to a fresh directory, repeat character detection, completion, restart, and reset with disposable fixtures, then close it.
- **Expected:** The same behavior works without Node, npm, EE2 sources, or repository content. Only documented companion-owned settings/progress are written; EE2 files remain untouched.

### Scenario 6 — Real EE2 character detection

- **Preconditions:** The user's real EE2 export and game are running.
- **Actions:** Produce a new supported character-bearing event through normal gameplay, switch characters if practical, and restart the companion.
- **Expected:** The displayed character matches the game and saved progress follows the correct character without manual entry.

Scenarios 1–5 use anonymized disposable fixtures. Scenario 6 requires the user's real EE2 installation/game and remains unverified until the user performs or participates in it.

## 8. Dependencies and assumptions

- Stages 1–3 remain approved and their guide, watcher, Electron, Vue, and IPC foundations are reused.
- EE2 emits the documented `level-up`, `permanent-bonus`, and `player-death` events with `charName`. These events may be infrequent; read-only behavior before the first new event is deliberate and user-approved.
- One active session per automatically detected character is deliberate and user-approved. Reset starts that active session over without retaining history.
- Exact trimmed case-sensitive character names are treated as distinct. League/account disambiguation is unavailable and is not inferred.
- Atomic rename is supported for companion-owned files in the same local Windows user-data directory; write failures must still be handled visibly.
- No new runtime or development dependency is expected.

## 9. Open questions

None.

## 10. Out-of-scope discoveries

- [TODO-001 — Prompt active-character detection](../../../TODO.md#todo-001--prompt-active-character-detection): identify the character promptly after login or startup instead of waiting for infrequent character-bearing events.
- [TODO-002 — NDJSON export stops after relogin](../../../TODO.md#todo-002--ndjson-export-stops-after-relogin): diagnose the upstream export failure and specify either a verified fix or a reliable alternative adapter.
- [TODO-003 — Investigate EE2 Leveling tab](../../../TODO.md#todo-003--investigate-ee2-leveling-tab): assess the fork-specific tab for useful data sources, behavior, and reusable contracts.

## 11. Completion report

Implementation and fixture-based verification are complete. The user confirmed real EE2/game behavior works and explicitly approved completion on 2026-11-26.

- Added independent character detection for the three documented event types, lifecycle invalidation, and active-character integration state.
- Added validated character/guide-scoped persistence in `checklist.json`, atomic serialized writes, accessible checkboxes, and confirmed guide/session/all-damaged-progress resets.
- Passed strict typecheck, ESLint, Prettier check, all 31 Vitest tests, production build, and portable packaging on 2026-11-26.
- Verified the real development renderer with disposable data: no history replay, character identification, completion, restart restoration, two-character isolation, reset scopes, cancellation, damaged-state blocking, and explicit recovery.
- Verified the final copied portable executable without a development server: fixture character detection and real checkbox persistence passed. Temporary fixtures and processes were removed.
- `ponytail-review` found only repeated IPC persistence handling; a shared save handler removed the duplication. No dependency or speculative abstraction was added.
- Durable character/session identity behavior is recorded in `SOL-008`.
- The user subsequently confirmed real EE2/game synchronization works. Follow-up research is tracked in `TODO-001` through `TODO-003` and is outside this completed stage.
