# 011 — Single-file multi-act content and visit sequencing

- **Status:** done
- **Created:** 2026-11-30
- **Approved:** 2026-12-02
- **Completed:** 2026-12-03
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
- final production content beyond the initial conversion of the raw act tables in section 2 (the bundled guide remains test content until that conversion is validated);
- translation of guide text. Only location (zone) titles are localized, as described below;
- public release or update configuration.

## 2. Functional behavior

### Content file

- Default location: `<userData>/apt-data/acts-guide/guide.json`. The `actsGuideFilePath` setting may replace it. An empty or `null` value means the default.
- A missing file is created automatically with the empty template `{ "schemaVersion": 3, "acts": [] }`. The default location's parent directory is created as needed. A custom location whose parent directory does not exist is reported as an error; the application does not create directories elsewhere.
- Schema 3 contains `schemaVersion` and a non-null `acts` array.
  - Act: `id`, `title` (single-language display text), non-empty `zones`, non-empty `visits`.
  - Zone: stable `id`, `aliases`, and `title` as a localized object with `en` required and `ru` optional. When `ru` is absent, the English title is shown.
  - Visit: `id`, `zoneId`, optional `title` (single-language display text), optional `optional` boolean (default `false`), ordered `items`, optional `notes` (single-language display text).
  - Item: `id`, `text` (single-language display text; an empty string is allowed), and the optional `autoComplete` rule from the existing item format.
- Single-language display text is the Russian source text as written. Schema 3 does not carry translations for guide body text, act titles, visit titles, or notes. This is a deliberate change from the localized shape of schema 2.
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
- Optional visits are sequenced like all other visits. The `optional` flag does not change counting.
- Scope:
  - **Extended mode disabled** (`actsGuideExtended` is `false`): counters are kept in memory for the session and reset on application restart.
  - **Extended mode enabled and character known:** counters are kept per exact character name and persisted in `apt-data/acts-guide-visits.json`.
  - **Extended mode enabled and character unknown:** entries are counted only in an in-memory bucket. Nothing is persisted, and the bucket is discarded when a character is identified.
- Switching the active character switches to that character's counters.
- Entries observed before a character is identified are not reassigned to that character afterwards.

### Widget

- The header shows the act title and the zone title, or the unknown or unmatched state.
- When the displayed visit is optional, the zone title is followed by the label `(опционально)` in parentheses. The label is a UI string from EE2's localization, not part of the zone title, and the stored zone title is unchanged.
- The body shows one visit: its title if present, its items in order, and notes. In extended mode, automatic and manual checklist behavior from `done-005` remains unchanged.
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

### Initial content from raw tables

The first real `guide.json` (acts 1–4) is built from the raw tables in `../content/source/`.

- **Source:** `act_1_raw.md` (25 rows), `act_2_raw.md` (27), `act_3_raw.md` (28), and `act_4_raw.md` (22), 102 rows in total. Each file has one heading (`## Акт N`) and one table with the columns `№`, `Локация`, `Действия`, and `Примечания`. The text is Russian; location names are English. These files are the only input for the initial content.
- **Output:** one schema 3 file with acts 1–4. Act titles are `Акт N`. `act-01.json` is not converted as is; it serves only as a reference for aliases (see below).
- **Rows to visits:** each row is one visit. Visit order is row order, which is the order used by the zone-entry counter. Visit IDs are stable and derived from the act number and row number, for example `act-1-r02`.
- **Location to zone:** the zone is the location name without a trailing parenthetical hint. The hints `(tp out)`, `(tp in)`, `(waypoint tp)`, and `(ship)` describe how the visit is reached and are not part of zone names or aliases. Rows with the same base name in one act share one zone, for example `Clearfell Encampment` rows 2, 6, 9, 18, 22, and 25. Distinct names such as `Clearfell` and `Clearfell Encampment` remain separate zones.
- **Actions to items:** split the Действия cell on `<br>` and on numbered markers (`1.`, `2.`, …). Each segment is one item, in table order, with its own stable item ID. The `Любой порядок:` (any order) prefix is removed; order-free steps are listed in the order they are mentioned.
- **Empty action cells:** a row with no actions stays a visit with one item whose text is an empty string. Rows: Act 2 rows 10, 11, 12, and 23; Act 3 row 5; Act 4 rows 4 and 20.
- **Optional visits:** a row whose steps are all marked `Опционально:` becomes a visit with `optional: true`. The prefix is removed from its step text, and the zone name is unchanged. The preceding row of the same act (its visit) gets the note `Зона <zone> опциональна.` Affected rows:
  - Act 1 row 23, The Manor Ramparts (note on row 22);
  - Act 2 row 3, Mawdun Quarry (note on row 2);
  - Act 2 row 6, Traitor's Passage (note on row 5);
  - Act 3 row 6, Infested Barrens (note on row 5).

  Rows that mix required and optional steps are not optional visits. Their optional steps keep the `Опционально:` text.
- **Notes:** the Примечания cell becomes the visit `notes`. Empty notes are omitted.
- **Text:** action text is kept in Russian as written. Guide text is not translated.
- **Zone titles:** English names from the tables. No Russian zone titles are available yet, so `ru` is omitted until they are added (TODO-007).
- **Aliases:** the tables contain no log names, so aliases must not be guessed from them. `act-01.json` contains log-style aliases for act 1 (`g1_1`, `g1_town`, `g1_2`, and so on) that can be checked and reused. Aliases for acts 2–4 and for ship or travel locations must be verified from real client logs and recorded before the file is validated.

## 3. Acceptance and verification

- [x] A single `guide.json` at the default location holds all acts; a multi-act fixture validates, and duplicate zone, alias, visit, or item IDs across acts are rejected.
- [x] A missing file is created with the empty template at the default location; the widget then shows the empty-guide message with the effective path.
- [x] A custom path with a missing parent directory reports an error and creates nothing.
- [x] A malformed, unsupported, or invalid file rejects the whole file, shows the warning with context, and uses the bundled fallback.
- [x] Startup shows the first zone and first visit of the first act without counting it.
- [x] A new zone entry selects the visit by counter; counts above the visit count show the last visit; a repeated event for the same zone does not count; a change to an unmatched zone counts as a change of zone.
- [x] An unmatched zone shows the explicit error and no visit.
- [x] An optional visit shows `(опционально)` after its zone title; the stored zone title does not contain the label; the preceding visit carries the note for the optional zone.
- [x] With extended mode disabled, counters are session-only and reset on restart.
- [x] With extended mode enabled, counters are per exact character, persist in `apt-data/acts-guide-visits.json`, survive restart, and switch with the active character. An unknown character is not persisted.
- [x] The widget has no buttons or navigation controls.
- [x] Settings prefill the default path; changing or clearing the path rereads or resets it; open-folder opens the effective folder; the reset group appears only in extended mode.
- [x] Reset guide clears checklist progress for all acts and visit counters for the active character, then rereads the file; reset all clears all progress and counters; cancellation changes nothing.
- [x] Config migration to version 38 adds `actsGuideFilePath: null` without changing other fields.
- [x] Existing `apt-data/acts-guide.json` progress loads with act IDs unchanged.
- [x] The initial `guide.json` converts all 102 raw table rows (acts 1–4) in `../content/source/` into visits in row order, following the rules in section 2. Empty-action rows keep one empty item, the four optional rows are flagged with their preceding notes, and the conversion check reports any row that does not map.
- [x] Renderer and main typecheck, lint, Prettier check, tests, and builds pass; main packaging succeeds.
- [x] Real-game zone sequences and reset scenarios are listed for user validation and remain unverified until performed.

## 4. Decisions and dependencies

- Agreed during planning: single file, act-free navigation, session versus per-character counters, unmatched-zone error, empty template, bundled fallback, current whole-file validation, path setting with default and open folder, reset group in settings, counters in a separate character list file, and no migration of schema 1 or 2.
- Agreed during content planning: raw tables as the only source for the initial content; empty action rows kept as empty items; `Любой порядок` removed; optional visits flagged with a label on the zone and a note on the preceding visit; guide text kept in Russian with only zone titles localized; English zone titles used until Russian titles are added.
- Deferred: Russian zone titles (TODO-007) and translation of the remaining guide text (TODO-008).
- **Assumption to confirm:** the reset group uses the existing `actsGuideExtended` configuration flag as its visibility condition. The word "checkbox" from planning refers to this existing flag, which has no UI control under the MVP specification.
- **Assumption to confirm:** *Reset guide* also clears the active character's visit counters.
- Unknown-character counters are not persisted and are not reassigned.
- The renderer supplies the configured path; main accepts only absolute `.json` paths and performs no other filesystem operation. The open-folder action opens the folder of the same validated path.
- Zone IDs are unique across the whole file. If a later act reuses a zone, that needs a separate decision.
- The bundled test guide remains only as the invalid-file fallback until the final content exists.
- The unreleased `apt-data/acts-guide/act-01.json` override is not supported, and no migration is planned.
- Open questions: the two assumptions above must be confirmed before approval. Aliases for acts 2–4 and ship or travel locations are required before the content is validated.

## Completion report

- **Implemented:** schema 3 single-file content with whole-file validation; default location `apt-data/acts-guide/guide.json` with empty template; `actsGuideFilePath` setting (config version 38); act-free visit navigation with zone-entry counters (session, per-character in `apt-data/acts-guide-visits.json`, unknown-character bucket); unmatched-zone error; optional label; reset group in settings, visible only with `actsGuideExtended`; open-folder action; removed widget footer buttons.
- **Content:** `specs/mvp-1.0.0/content/guide.json` converts all 102 raw rows (acts 1–4) by `specs/mvp-1.0.0/content/convert-raw-tables.mjs`. Aliases were confirmed by the user from `Client.txt` (SOL-013). Locations without a table row or outside the acts (Trial of the Sekhemas, The Temple of Chaos, The Trial of Chaos, Plunder's Point, Vaal Ruins, Shrine Hideout) are intentionally not mapped (decision of 2026-12-03).
- **Verification:** renderer and main type checks, lint, and builds pass; 29 Acts Guide tests pass, including the converted-content test. Full renderer run has a pre-existing failure in `client-log.test.ts` ("Should parse full campaign client log"), which also fails on the unmodified code. `augment.test.ts` failed once under load and passes alone.
- **Real-game validation:** performed by the user on 2026-12-03; reported as working.
- **Deviations:** the Acts Guide content file replaces `act-01.json` completely; `reset-character` is no longer exposed in the widget. The bundled `renderer/public/data/acts-guide/guide.json` remains the test fallback.
- **Follow-ups:** TODO-007 (Russian zone titles), TODO-008 (guide text translation).
