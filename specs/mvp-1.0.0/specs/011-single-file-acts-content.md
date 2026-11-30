# 011 — Single-file multi-act content and visit sequencing

- **Status:** draft
- **Created:** 2026-11-30
- **Approved:** pending
- **Completed:** pending
- **MVP stage:** 1.1 (revision of the integrated baseline in `done-005`)

## 1. Goal and scope

Replace the one-file-per-act content model with a single user-editable JSON file that contains all acts. Remove manual act, visit, and zone navigation. The widget shows the current act and zone and one visit, selected by a zone-entry counter. Move resets into settings, make the content file location configurable with a visible default, and create an empty template when the file is missing.

This specification supersedes these behaviors from `done-005`:

- numbered visit navigation and manual visit selection;
- startup as unknown zone, and first-visit fallback for unknown zones;
- the Reload guide, Reset guide, and Reset character buttons in the widget footer;
- the hard-coded `act-01` guide ID and the `act-01.json` override filename.

It partially supersedes the fixed-filename rule in `007-evidence-based-automatic-completion.md`, which remains unfinished.

Non-goals:

- new parser events, new character detection, or new automatic completion rules;
- migration of schema 1 or 2 content or of the unreleased `apt-data/acts-guide/act-01.json` override;
- migration of standalone progress;
- final production content (the bundled guide remains test content);
- public release or update configuration.

## 2. Functional behavior

### Content file

- Default location: `<userData>/apt-data/acts-guide/guide.json`. The `actsGuideFilePath` setting may replace it. An empty or `null` value means the default.
- A missing file is created automatically with the empty template `{ "schemaVersion": 3, "acts": [] }`. The default location's parent directory is created as needed. A custom location whose parent directory does not exist is reported as an error; the application does not create directories elsewhere.
- Schema 3 contains `schemaVersion` and a non-null `acts` array. Each act has `id`, localized `title`, non-empty `zones` and `visits`, and optional `notes` per visit. Zones have stable `id`, `aliases`, and localized `title`. Visits have `id`, `zoneId`, optional localized `title`, ordered non-empty `items`, and optional `notes`. Items keep the existing `id`, `text`, and optional `autoComplete` rule.
- Validation is whole-file. Act IDs are unique. Zone IDs, aliases (case-insensitive), visit IDs, and item IDs are unique across the entire file. Every visit's `zoneId` exists in the same act. Every zone has at least one visit.
- An empty `acts` array is valid and shows the empty-guide message below.
- Malformed JSON, unreadable files, unsupported schema, or failed validation reject the entire file. The widget shows the error with item/path context and uses the bundled guide as a fallback. The bundled fallback is `renderer/public/data/acts-guide/guide.json`, a schema 3 file with the current test content.

### Empty guide

When the file contains no acts, the widget shows a localized message: the guide is empty and the user should add acts to the file, followed by the effective path. No buttons are shown in the widget.

### Zone and act state

- The current zone comes from the existing `load-zone` event and is unchanged.
- At startup, before any zone event, the widget shows the first zone and its first visit of the first act. This initial display is not counted as an entry.
- A zone that matches an ID or alias (case-insensitive) selects its act and zone. The visit is chosen by the counter below.
- A zone parsed from the log that does not match any zone in the file shows an explicit error: the guide has no such zone, with the zone name from the log. No visit is shown.

### Visit sequencing

- An **entry** is a `load-zone` event whose zone differs from the previous observed zone in the same scope. A repeated event for the same zone does not count. Unmatched zones are tracked as the previous zone but are not stored in counters.
- The counter for a zone is the number of entries into that zone. The displayed visit is the zone's visit at position `min(counter, visitCount)`, using file order, so a count above the number of visits shows the last visit.
- Scope:
  - **Extended mode disabled** (`actsGuideExtended` is `false`): counters are kept in memory for the session and reset on application restart.
  - **Extended mode enabled and character known:** counters are kept per exact character name and persisted in `apt-data/acts-guide-visits.json`.
  - **Extended mode enabled and character unknown:** entries are counted only in an in-memory bucket. Nothing is persisted, and the bucket is discarded when a character is identified.
- Switching the active character switches to that character's counters.
- Entries observed before a character is identified are not reassigned to that character afterwards.

### Widget

- The header shows the act title and the zone title, or the unknown or unmatched state.
- The body shows one visit: its title if present, its items, and notes. In extended mode, automatic and manual checklist behavior from `done-005` remains unchanged.
- There are no visit buttons, act navigation, reload button, or reset buttons in the widget.
- Existing states remain: no active character in extended mode, saving, storage error, and content warnings.

### Settings

- **Content file:** a path field prefilled with the effective path. Empty means default. Changing the path rereads the file.
- **Open folder:** opens the folder that contains the effective content file.
- **Reset group (visible only when extended mode is enabled):**
  - *Reset guide* asks for confirmation. It clears checklist progress for all acts and the visit counters of the active character, then rereads the content file.
  - *Reset all saved progress* asks for confirmation. It clears all checklist progress and all character visit counters, as the current recovery action does.
- The reset group is hidden when extended mode is disabled. There is no UI toggle for extended mode, consistent with the MVP specification.

### Persistence failures

Checklist persistence keeps the existing behavior from `done-005`. Visit counter write failures show a visible storage error. In-memory counting continues, and the failure is never reported as saved.

## 3. Technical approach

### Verified entities to reuse or modify

Paths are relative to `../Exiled-Exchange-2`.

- `renderer/public/data/acts-guide/act-01.json`: replaced by `guide.json` in schema 3 with one act.
- `renderer/src/web/acts-guide/guide.ts`: validation changes from one guide to `acts`; zone matching and visit lookup operate across acts.
- `renderer/src/web/acts-guide/rules.ts`: `evaluateAutoComplete` receives the flattened content so rules can resolve zones across acts.
- `renderer/src/web/acts-guide/state.ts`: manual visit and act selection, `reload`, and the previous `resetCharacter` action are removed. Zone-entry tracking and counters are added.
- `renderer/src/web/acts-guide/WidgetActsGuide.vue`: navigation and footer removed; header and single visit kept.
- `renderer/src/web/acts-guide/settings-acts-guide.vue`: path field, open-folder action, and extended-only reset group added.
- `main/src/host-files/ActsGuideContent.ts`: reads and creates the content file at the validated effective path. It is no longer limited to a fixed filename.
- `main/src/host-files/ActsGuideStore.ts`: removes the `act-01` whitelist and validates the guide ID shape. Content existence is checked by the renderer, which owns the content.
- `main/src/AppTray.ts`: existing `shell.openPath` pattern for opening the data folder.
- `renderer/src/web/Config.ts`: `configVersion` 38 adds `actsGuideFilePath: string | null` with default `null`. Other fields are unchanged.
- `renderer/src/web/client-log/client-log.ts` and `ipc/types.ts`: existing `load-zone` event and identity state are reused. No parser change is needed.
- `renderer/public/data/*/app_i18n.json` and the existing localization pipeline: new and removed guide strings.
- `specs/USER_GUIDE.md`: sections on navigation, customization, and resets are rewritten.

### New entities

- `renderer/src/web/acts-guide/visit-sequence.ts` (name flexible): pure functions for entry detection, counter increments, and visit index selection.
- `main/src/host-files/ActsGuideVisitStore.ts`: serialized, atomic persistence for `apt-data/acts-guide-visits.json` with schema:

  ```json
  { "schemaVersion": 1, "characters": { "<exact name>": { "zones": { "<zoneId>": 2 } } } }
  ```

  Character names follow the existing exact trimmed case-sensitive rule. Only matched zone IDs are stored.

### Narrow IPC additions

All operations are typed and narrow. No generic filesystem access is exposed.

- `CLIENT->MAIN::acts-guide-content-request` gains `path: string | null`. Main validates that the path is absolute and ends in `.json`. `null` resolves to the default path. Main reads or creates that file and returns the content, the effective path, and any message.
- `CLIENT->MAIN::acts-guide-location-request`: returns the default path and effective path for settings prefill.
- `CLIENT->MAIN::acts-guide-open-folder` with a `path` payload: main applies the same validation, then opens the containing folder.
- `CLIENT->MAIN::acts-guide-visit-entry` with `characterName` and `zoneId`: main increments the counter under the store queue, writes atomically, and broadcasts a snapshot for the character.
- The existing reset operations remain, with `reset-guide` also clearing that character's visit counters.

### Data flow

1. The renderer sends the configured path, or `null`, with each content request.
2. The renderer validates the response and selects the act and zone from the current zone event.
3. On a new zone entry, character-scoped counts go through main, while session counts remain in memory.
4. The widget renders the act, zone, and visit chosen from the counter.

### Ordered work plan

1. Migrate the bundled content and validation to schema 3 with focused tests.
3. Implement the pure visit sequencing module and tests.
4. Update renderer state, widget, and removed controls.
5. Implement main-side content path handling, open folder, and visit store.
6. Implement settings, config migration, localization, and user guide updates.
7. Run focused tests, then full renderer and main checks, and build and package the main process.
8. Exercise targeted UI, persistence, and fixture scenarios. Request real-game user validation.

## 4. Acceptance and verification

- [ ] A single `guide.json` at the default location holds all acts; a multi-act fixture validates, and duplicate zone, alias, visit, or item IDs across acts are rejected.
- [ ] A missing file is created with the empty template at the default location; the widget then shows the empty-guide message with the effective path.
- [ ] A custom path with a missing parent directory reports an error and creates nothing.
- [ ] A malformed, unsupported, or invalid file rejects the whole file, shows the warning with context, and uses the bundled fallback.
- [ ] Startup shows the first zone and first visit of the first act without counting it.
- [ ] A new zone entry selects the visit by counter; counts above the visit count show the last visit; a repeated event for the same zone does not count; a change to an unmatched zone counts as a change of zone.
- [ ] An unmatched zone shows the explicit error and no visit.
- [ ] With extended mode disabled, counters are session-only and reset on restart.
- [ ] With extended mode enabled, counters are per exact character, persist in `apt-data/acts-guide-visits.json`, survive restart, and switch with the active character. An unknown character is not persisted.
- [ ] The widget has no buttons or navigation controls.
- [ ] Settings prefill the default path; changing or clearing the path rereads or resets it; open-folder opens the effective folder; the reset group appears only in extended mode.
- [ ] Reset guide clears checklist progress for all acts and visit counters for the active character, then rereads the file; reset all clears all progress and counters; cancellation changes nothing.
- [ ] Config migration to version 38 adds `actsGuideFilePath: null` without changing other fields.
- [ ] Existing `apt-data/acts-guide.json` progress loads with act IDs unchanged.
- [ ] Renderer and main typecheck, lint, Prettier check, tests, and builds pass; main packaging succeeds.
- [ ] Real-game zone sequences and reset scenarios are listed for user validation and remain unverified until performed.

## 5. Decisions and dependencies

- Agreed during planning: single file, act-free navigation, session versus per-character counters, unmatched-zone error, empty template, bundled fallback, current whole-file validation, path setting with default and open folder, reset group in settings, counters in a separate character list file, and no migration of schema 1 or 2.
- **Assumption to confirm:** the reset group uses the existing `actsGuideExtended` configuration flag as its visibility condition. The word "checkbox" from planning refers to this existing flag, which has no UI control under the MVP specification.
- **Assumption to confirm:** *Reset guide* also clears the active character's visit counters.
- Unknown-character counters are not persisted and are not reassigned.
- The renderer supplies the configured path; main accepts only absolute `.json` paths and performs no other filesystem operation. The open-folder action opens the folder of the same validated path.
- Zone IDs are unique across the whole file. If a later act reuses a zone, that needs a separate decision.
- The bundled test guide remains only as the invalid-file fallback until the final content exists.
- The unreleased `apt-data/acts-guide/act-01.json` override is not supported, and no migration is planned.
- Open questions: none blocking approval, subject to the two assumptions above.

## Completion report

Pending implementation and user approval.
