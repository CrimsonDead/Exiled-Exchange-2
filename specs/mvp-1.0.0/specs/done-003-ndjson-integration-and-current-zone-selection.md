# 003 — NDJSON integration and current-zone guide selection

- **Status:** done
- **Created:** 2026-11-26
- **Approved:** 2026-11-26
- **Completed:** 2026-11-26
- **MVP stage:** 3

## 1. Summary

Connect the companion to EE2's exported `client-log.ndjson` so a new `load-zone` event selects the matching local guide. Automatically discover the export path from EE2's standard Windows configuration, provide a manual file-picker fallback, and make connection, stale, unknown-zone, and unmatched-zone states visible without guessing.

The guide must remain manually browsable when EE2 is unavailable. This stage changes only zone detection and guide selection; checklist progress and automatic item completion remain later work.

## 2. Functional description and scope

The user can:

- start the application and have it read the standard installed EE2 configuration without modifying EE2;
- see whether EE2 export is configured, connecting, connected, stale, disconnected, or requires attention;
- see the detected NDJSON path and select a different `client-log.ndjson` through a native file dialog;
- keep a manually selected path across application restarts and return to automatic detection deliberately;
- see an unknown current zone on startup until a newly appended applicable `load-zone` arrives;
- have a newly detected zone select its matching guide automatically;
- continue browsing every zone visit manually, including repeated visits, regardless of connection state;
- see the current game zone separately from the manually displayed guide when they differ;
- see an explicit no-matching-guide state for a valid but unknown EE2 zone ID;
- continue viewing the last selected guide as stale reference content when the file becomes temporarily unreadable, with a clear status that it may no longer be current.

Automatic discovery reads `%APPDATA%/exiled-exchange-2/apt-data/config.json`. It checks `readClientLog`, `enableAlphas`, and membership of `library` in `alphas`, then reads `libraryOutputPath` from the library widget. A nonempty custom output path selects `<libraryOutputPath>/client-log.ndjson`; otherwise the default is `%APPDATA%/exiled-exchange-2/apt-data/csv-data/client-log.ndjson`. A disabled or incomplete export produces an actionable configuration state. Manual file selection remains available even when automatic discovery fails or reports export disabled.

The application starts at the current end of the NDJSON file and does not replay existing history. A truncated, replaced, deleted, or newly recreated file invalidates the previous detected zone and returns it to unknown until a new applicable event arrives. Temporary read failures do not invent a zone or silently claim that the old guide is current.

The connection is stale after 30 seconds without a successful filesystem check/read. Successful checks with no new events still count as healthy, so ordinary time spent in one zone does not cause a stale state. Recovery returns to connected automatically.

For a zone with multiple visits, automatic selection always chooses the first visit in guide order. It does not infer route progress or choose a later repeated visit. Those visits remain manually selectable. Every newly accepted `load-zone` applies this same rule, including re-entry into the current zone.

Only valid `load-zone` events affect current-zone detection. `areaLevel` and `seed` are metadata, `map-nav` never selects a zone, and unrelated or unknown event types are ignored. Among newly read events, the applicable event with the greatest `ts` wins; an event older than the currently applied event is ignored. Equal timestamps are resolved by later file order.

### Functional non-goals

- No checklist interaction, completion persistence, character/session identity, reset, or automatic completion rules.
- No diagrams, new guide content beyond required zone aliases, or additional acts.
- No raw `Client.txt` parsing, EE2 HTTP/WebSocket connection, process injection, game-memory access, or gameplay automation.
- No writes to EE2 configuration or NDJSON files and no EE2 installation changes.
- No live watching of EE2's configuration for setting changes; automatic discovery runs on startup and on an explicit retry/return-to-automatic action.
- No overlay, global hotkeys, click-through, remote content, or new settings framework.

## 3. Technical description and scope

### Existing entities to reuse

- `src/main/main.ts`: Electron lifecycle, IPC registration, and window delivery.
- `src/main/guideLoader.ts`: bundled guide loading and validation.
- `src/preload/preload.ts`: narrow typed `contextBridge` API.
- `src/shared/contracts.ts`: application and guide DTOs.
- `src/renderer/App.vue`: existing guide navigation and loading/error/empty presentation.
- `config/guides/act-01.json`: stable zone IDs, aliases, and ordered visits.
- `package.json`: existing scripts and packaging; no new dependency is expected.
- `SOLUTIONS.md` entries `SOL-002`, `SOL-003`, and `SOL-004`.
- Read-only EE2 references: `docs/client-log-parser.md`, `ipc/types.ts`, `main/src/host-files/ConfigStore.ts`, `main/src/host-files/FileWriter.ts`, and `renderer/src/web/Config.ts` in `../Exiled-Exchange-2`.

### Existing entities to modify

- `src/main/main.ts`: create and dispose one integration controller, register only its specific IPC operations, and push sanitized state updates to the renderer.
- `src/preload/preload.ts`: expose integration snapshot/subscription, native NDJSON selection, and return-to-automatic-detection operations; expose no generic filesystem or IPC API.
- `src/shared/contracts.ts`: add discriminated connection state, current-zone metadata, integration snapshots, and narrow operation results.
- `src/renderer/App.vue`: display connection/current-zone status, path and connection actions, unmatched/unknown states, and automatic/manual selection without treating stale content as live.
- `config/guides/act-01.json`: add verified EE2 IDs as aliases while retaining names and stable IDs: `g1_1` for The Riverbank, `g1_town` for Clearfell Encampment, `g1_2` for Clearfell, `g1_4` for The Grelwood, `g1_5` for The Red Vale, and `g1_6` for The Grim Tangle. Real EE2 NDJSON uses lowercase zone IDs; matching remains case-sensitive.
- `docs/USER_GUIDE.md`: document required EE2 settings, automatic/manual path selection, status meanings, startup behavior, stale content, and mutable settings removal.
- `docs/mvp-1.0.0/MVP.md`: link and track this specification.
- `AGENTS.md`: update only if documented behavior, commands, or layout actually change.

### New entities to create

- `src/main/ee2Discovery.ts`: read-only EE2 config discovery and validation of only the required fields, returning a resolved NDJSON path or actionable typed error.
- `src/main/ndjsonWatcher.ts`: bounded incremental NDJSON reading, file lifecycle handling, event parsing, and connection status callbacks.
- `src/main/integrationSettings.ts`: validated persistence of the manual path override under this application's Electron `userData` directory, separate from bundled `config/`.
- `src/main/zoneIntegration.ts`: coordinate discovery, manual selection, watcher lifetime, current-zone ordering, and renderer snapshots.
- A small pure zone-matching helper only if keeping selection logic outside Vue would otherwise be unclear.
- Focused Vitest files and anonymized NDJSON/EE2 configuration fixtures under `tests/`; no real user paths, account names, or logs.

### Architectural approach

- Keep all EE2 config, NDJSON, native dialog, and mutable-settings access in main. The renderer receives DTOs and subscribes to one typed integration-state event through preload. Validate persisted/discovered JSON and file-picker results at trust boundaries; ignore unknown compatible fields.
- Automatic mode is the default. A successful manual selection stores a path override and restarts the watcher at that file's current end. Returning to automatic mode removes only that override, rediscovers EE2 settings, and restarts the watcher. Canceling the dialog changes nothing. Invalid or damaged companion settings produce a visible nonfatal error and leave automatic/manual recovery available. An NDJSON file that does not exist yet is a connecting/waiting state rather than an error because EE2 creates it lazily on the first exported event.
- Use Node filesystem facilities only: `fs.watch` for prompt notifications plus a polling safety net for Windows reliability. Duplicate notifications and overlapping reads are coalesced. Track file identity metadata and size, retain a byte offset, and read only appended bytes in bounded chunks.
- Decode bytes with `StringDecoder`, buffer an incomplete trailing line, and preserve split UTF-8 characters. Bound the pending line and diagnostic counts; discard malformed or oversized lines without stopping subsequent parsing. Do not retain the file's event history.
- Reset offset, decoder/buffer state, timestamp ordering, and current zone after truncation, replacement, deletion, or recreation. Ignore stale filesystem callbacks from an older watcher after a path change or shutdown.
- Parse each complete line as unknown data. Accept a `load-zone` only when its documented `ts`, `ms`, `zone`, `areaLevel`, and `seed` fields have valid finite-number/nonempty-string types. Tolerate additional fields, malformed lines, and unknown event types. Use `ts` for ordering as described above; never use `areaLevel`, `seed`, or `map-nav` as a zone identifier.
- Main publishes the latest valid current zone ID and event timestamp together with independent connection status and source/path information. Zone-to-guide matching is a pure operation over validated guide aliases. Exact ID/alias matching is case-sensitive; no fuzzy title matching.
- On a matched event, select the first guide visit whose `zoneId` matches the zone containing that alias. Manual navigation does not alter current-game-zone state. A later applicable event resumes automatic selection. An unmatched valid zone clears automatic guide selection and shows the unmatched zone ID while leaving manual navigation available.
- Stale/disconnected status and current-zone status are independent. Keep temporarily unavailable content visibly labeled as potentially outdated; clear the detected zone when file lifecycle changes invalidate it. Guide JSON errors retain the existing stage-2 error behavior.
- Stop watchers, timers, and subscriptions on window/application shutdown. Preserve `contextIsolation: true`, `sandbox: true`, and `nodeIntegration: false`, and make no network connections.

## 4. Work plan

1. Add the verified EE2 zone aliases and focused matching tests, including repeated visits and unmatched IDs.
2. Implement and test read-only EE2 discovery and companion-owned manual-path persistence.
3. Implement and test bounded incremental NDJSON reading, event validation/ordering, stale detection, and file lifecycle recovery.
4. Coordinate watcher/source state in main and expose the minimal snapshot, subscription, file-picker, and automatic-mode IPC contracts.
5. Extend the Vue UI with connection/current-zone status and actions while preserving manual guide browsing and existing content errors.
6. Update the user guide and roadmap, then run typecheck, ESLint, Prettier check, Vitest, production build, and portable packaging.
7. Exercise development and copied portable behavior with disposable NDJSON/config fixtures; request user validation with the real EE2 installation and game.
8. Review changed code with `ponytail-review`, apply in-scope findings, and complete the verification report for approval.

## 5. Acceptance criteria

- [ ] A standard EE2 configuration is discovered read-only, including custom and default export directories; disabled or malformed export settings produce actionable visible states.
- [ ] The user can select an NDJSON file through a native dialog, the path survives restart, cancellation has no effect, and returning to automatic detection works.
- [ ] Startup does not replay existing NDJSON history and reports unknown current zone until a new applicable event arrives.
- [ ] Each new applicable zone event selects the first matching visit by stable zone ID/alias; all visits remain manually navigable and repeated-zone behavior follows this simple rule.
- [ ] Unknown current zones and valid zones without guides are visibly distinct from connected/disconnected/stale status; no guide is guessed from `map-nav`, level, seed, or fuzzy names.
- [ ] Partial lines, split UTF-8, malformed/oversized lines, unknown events/fields, duplicate notifications, and unordered events do not crash or incorrectly change selection.
- [ ] Truncation, replacement, deletion, and recreation reset offsets/buffers and invalidated zone state; recovery does not reread stale history as new.
- [ ] After 30 seconds without a successful file check/read the UI reports stale; healthy idle files do not become stale merely because no events arrive, and recovery is automatic.
- [ ] Temporary failures never present an old guide as confidently current, and the guide remains manually readable where content is available.
- [ ] Renderer access remains limited to narrow typed IPC; EE2 files are never modified, and no new dependency or network service is introduced.
- [ ] The copied portable application performs discovery/manual selection and fixture-driven zone changes without Node, npm, EE2 sources, a development server, or build-machine paths.
- [ ] Typecheck, lint, format check, tests, production build, and portable packaging pass.

## 6. Automated tests

- **EE2 discovery (Vitest):** default output path, custom output path, missing config, malformed JSON, missing library widget, disabled client-log reading, disabled library alpha, wrong field types, and unknown additional fields. Use anonymized temporary paths.
- **Companion settings (Vitest):** missing settings default to automatic mode, valid manual path round-trip, damaged settings error/recovery, cancellation preserving state, and clearing only the manual override.
- **NDJSON parser/reader (Vitest):** arbitrary chunk boundaries, CRLF/LF, incomplete trailing lines, split multibyte UTF-8, malformed JSON, oversized lines, valid additional fields, unknown event types, and invalid `load-zone` payloads.
- **Ordering (Vitest):** multiple events in one append choose greatest `ts`, older delayed events are ignored, equal timestamps use file order, and only `load-zone` affects the zone.
- **File lifecycle (Vitest with temporary files/fake clocks where appropriate):** append, truncation, same-size replacement, deletion/recreation, permission/read errors, duplicate notifications, path changes, shutdown, and recovery without historical replay.
- **Health (Vitest):** 30-second stale transition, successful idle checks preventing stale, disconnected errors, and recovery.
- **Guide matching (Vitest):** all six EE2 aliases resolve correctly, first repeated visit wins, unknown IDs return no match, and manual visit choices are not rewritten as route progress.
- **Toolchain checks:** strict typecheck, ESLint, Prettier, production build, and electron-builder packaging.
- **Artifact checks:** inspect packaged resources and launch a copied executable with disposable EE2/NDJSON fixtures outside the repository.

## 7. Manual user-validation scenarios

### Scenario 1 — Automatic EE2 discovery

- **Preconditions:** EE2 is installed with Client Log reading and Library/Item Data Collection enabled; the companion is closed.
- **Actions:** Start the companion and inspect the detected path and connection state.
- **Expected:** The correct `client-log.ndjson` is found without editing EE2; startup shows unknown current zone until a new event, with an actionable message if export is disabled.

### Scenario 2 — Real zone changes

- **Preconditions:** Automatic discovery is connected and the game/EE2 are running.
- **Actions:** Enter The Riverbank, Clearfell Encampment, Clearfell, The Grelwood, The Red Vale, and The Grim Tangle; revisit Clearfell Encampment and manually select its later visits.
- **Expected:** Each new `load-zone` selects the corresponding guide; revisits select the first matching visit, later visits remain manually available, and current-game-zone/status text remains accurate.

### Scenario 3 — Manual fallback and restart

- **Preconditions:** Automatic discovery is unavailable or a disposable NDJSON fixture is preferred.
- **Actions:** Choose the fixture through the dialog, cancel a second dialog, restart the application, then return to automatic detection.
- **Expected:** The selected file is used and persisted, cancellation changes nothing, and automatic mode rediscovers EE2 without deleting other application or EE2 data.

### Scenario 4 — Startup and unhealthy file states

- **Preconditions:** A disposable NDJSON file contains historical events.
- **Actions:** Start on that file, append valid/malformed/partial events, truncate/delete/recreate it, and simulate a read stall or failure longer than 30 seconds where practical.
- **Expected:** History is not replayed, valid new events work, bad input is nonfatal, lifecycle changes return current zone to unknown, stale/disconnected states are visible, and recovery works.

### Scenario 5 — Unmatched zone and stale reference content

- **Preconditions:** A guide is currently displayed and a disposable source is connected.
- **Actions:** Append an unknown but valid `load-zone`, then interrupt file access; manually browse available visits.
- **Expected:** The unmatched ID and lack of guide are explicit, subsequent stale/disconnected content is labeled as potentially outdated, and manual browsing does not claim to be live detection.

### Scenario 6 — Copied portable artifact

- **Preconditions:** Packaging has completed and development servers are stopped.
- **Actions:** Copy only the portable executable to a fresh directory, use disposable config/NDJSON fixtures, repeat connection and zone changes, close it, and delete disposable data after exit.
- **Expected:** The same integration works without Node, npm, EE2 sources, or repository content. EE2 files are untouched; only documented companion-owned manual settings remain unless the user deletes them.

Scenarios 1 and 2 require the user's real EE2 installation/game and remain unverified until the user performs or participates in them. Other scenarios use anonymized disposable fixtures.

## 8. Dependencies and assumptions

- Stages 1 and 2 remain approved and their guide, Electron, Vue, and IPC foundations are reused.
- The installed Windows EE2 stores its configuration at `%APPDATA%/exiled-exchange-2/apt-data/config.json`; custom portable/dev EE2 locations may require manual NDJSON selection.
- EE2 continues writing the documented NDJSON contract. Its configuration is treated as read-only external input and validated rather than trusted.
- The six alias mappings listed above are assumptions based on the documented EE2 zone IDs. Real-game confirmation is still required.
- Starting from end-of-file and always choosing the first matching repeated visit are deliberate user-approved simplifications for this stage.
- The 30-second stale threshold is fixed for this stage; no user-facing timing configuration is added.
- No new runtime or development dependency is expected.

## 9. Open questions

None.

## 10. Out-of-scope discoveries

None at specification time. Record later discoveries in `TODO.md` and link them here.

## 11. Completion report

Implemented read-only EE2 discovery, persisted manual NDJSON selection, bounded incremental watching, lifecycle and health states, typed IPC, automatic first-visit selection, and manual browsing. All typecheck, lint, formatting, 18 automated tests, production build, and portable packaging checks passed. Fixture-driven development and copied portable runs passed. The user enabled real EE2 export, verified real lowercase zone events and the lowercase-alias fix, and confirmed that the integration works. Durable decisions and resolved diagnostics are recorded in `SOL-007`, `ISS-001`, and `ISS-002`.
