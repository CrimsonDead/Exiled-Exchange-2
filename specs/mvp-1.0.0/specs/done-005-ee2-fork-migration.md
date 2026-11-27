# 005 — EE2 fork migration

- **Status:** done
- **Created:** 2026-11-27
- **Approved:** 2026-11-27
- **Completed:** 2026-11-27
- **MVP stage:** 1

## 1. Goal and scope

Migrate the approved standalone prototype's guide behavior into the editable `../Exiled-Exchange-2` fork as a single EE2 overlay widget. The integrated baseline must provide the bilingual Act 1 guide, manual visit navigation, event-driven zone selection, per-character manual completion, restart persistence, and confirmed guide/character/all-damaged-progress resets.

The guide consumes EE2's in-process `useClientLog()` state. A second application, NDJSON export, Library alpha, companion preload bridge, and companion-specific connection/path controls are removed from the product path. Existing EE2 features and the standalone source tree remain otherwise unchanged.

This specification authorizes only the baseline migration. Prompt character detection, new log events, NDJSON reliability fixes, automatic completion, diagrams, public release configuration, and deletion of the legacy prototype are separate work.

## 2. Functional behavior

### Widget and navigation

- Register one non-removable, single-instance widget with stable type `acts-guide`, title `Guide`, and a useful default anchor. It participates in the existing EE2 widget menu, show/hide, positioning, focus, and configuration behavior.
- Add an Acts Guide settings entry using EE2's settings conventions. Settings expose relevant guide status and deliberate reset/recovery actions; they do not contain NDJSON discovery or path selection.
- Display the bundled Act 1 guide in the EE2 language when a translation exists, otherwise use English per field. The user does not edit a separate `config/settings.json`.
- Show ordered visit buttons, including repeated visits to one zone, ordered checklist items, and optional notes. Keep act/zone context visible while items scroll. Manual visit selection remains available in every integration state and does not change detected game state.

### Zone state

- Reuse `load-zone` parsing and `useClientLog()` as the only source of current zone. The last applicable newly parsed zone establishes the guide zone; `map-nav`, area level, seed, and fuzzy titles never select a guide.
- Add guide-specific nullable/known state rather than treating XP Tracker's initial `G1_1` display default as evidence that the player is in The Riverbank. Startup shows unknown zone until a zone is parsed. Existing XP Tracker defaults and behavior must not change.
- On a valid zone, automatically select the first guide visit matching its stable ID or lowercase EE2 alias. Repeated entry applies the same rule. A valid zone with no match shows the zone ID and an explicit no-matching-guide state without disabling manual browsing.
- This stage does not add a second stale/disconnected pipeline. It shows unknown when no in-process zone has been observed and relies on existing EE2 log diagnostics for watcher failures.

### Character and checklist state

- Preserve the prototype baseline: only newly parsed `level-up`, `permanent-bonus`, and `player-death` events with nonempty trimmed `charName` identify the active character. `load-zone` and `skill-point` do not. Do not infer identity from prior characters or file history.
- Extend the shared client-log state so all three existing event types update guide-visible character identity. Keep exact trimmed case-sensitive names and one continuing active session per character. Repeating the same character does not reset progress; a different character selects independent progress.
- Until a character is known, guide content is readable, no previous character's checkmarks are shown, and editing is disabled with a visible explanation. This known limitation is resolved, if evidence permits, in specification 006.
- Once known, every item has an accessible checkbox for completion/uncompletion. Saving is automatic; the UI reports pending/failure states and never claims a failed write succeeded. Temporary absence of newer log events does not clear a known character.
- Confirmed **Reset guide** clears only the current character/guide. Confirmed **Reset character** clears all guide progress for only that character. Cancel changes nothing.
- Damaged or unreadable saved progress blocks normal mutation and preserves the damaged data. A separately confirmed recovery action clearly warns that it clears saved guide progress for **all characters**. Bundled content remains readable.

### Non-goals

- No migration of standalone `integration.json`, standalone `checklist.json`, or real user data. The integrated store starts empty unless a later explicitly approved migration says otherwise.
- No new parser patterns, prompt login detection, automatic checklist rules, images, external links, remote content, new dependencies, or changes to trade/price-check/native overlay behavior.
- No requirement to repair NDJSON after relogin. The integrated guide does not read that file. Existing export behavior must not regress.

## 3. Technical approach

### Verified EE2 entities to reuse

All target paths are relative to `../Exiled-Exchange-2`:

- `specs/`: the fork-local home for all Acts Guide documentation, including its `AGENTS.md`, roadmap, task specifications, `SOLUTIONS.md`, `ISSUES.md`, `TODO.md`, and `USER_GUIDE.md`. Do not place or merge these files into EE2's existing `docs/`. During migration, copy/adapt the applicable documentation from this repository's `docs/` and root journals into `specs/`, preserving relative links or updating them deliberately. EE2's existing `docs/` remains upstream-owned.
- `renderer/src/web/overlay/Widget.vue`, `widgets.ts`, `interfaces.ts`, `WidgetMenu.vue`, and `OverlayWindow.vue`: existing widget wrapper, metadata, visibility, positioning, and manager.
- `renderer/src/web/overlay/widget-registry.ts`: explicit component registration; default widget construction already flows through `Config.ts`.
- `renderer/src/web/Config.ts`: typed `Widget` configuration, `defaultConfig()`, `upgradeConfig()`, language, and persistence integration.
- `renderer/src/web/settings/SettingsWindow.vue`, `settings-leveling.vue`, and `settings/utils.ts`: settings navigation and config helpers.
- `renderer/src/web/client-log/client-log.ts`, `client-log-parser.ts`, and `ipc/types.ts`: existing parsed event/state pipeline. Reuse existing event types without changing parser output. In guide-visible identity only, remove a leading chat colon after trimming `charName`, so the existing `player-death` payload identifies the same character as the other supported events.
- `renderer/src/web/i18n.ts` and `renderer/public/data/*/app_i18n.json`: existing UI localization. Guide content itself remains bilingual JSON.
- `main/src/host-files/ConfigStore.ts`: existing main-side persistence/location conventions to inspect and follow where applicable.
- Existing renderer/main Vitest, TypeScript, ESLint, Prettier, Vite, esbuild, and electron-builder toolchains. No new dependency is required.

### Legacy sources to adapt

All source paths are relative to the documentation repository:

- `config/guides/act-01.json`: copy content without changing stable IDs, order, instructions, notes, or aliases except for demonstrated migration defects.
- `src/main/guideLoader.ts`: port runtime validation and per-field localization into renderer-safe pure modules. Replace filesystem loading and `settings.json` with a static bundled JSON import and EE2's configured language.
- `src/main/zoneMatching.ts`: port the pure exact ID/alias matcher.
- `src/main/checklistStore.ts`: port schema validation, deep-copy/serialized mutation semantics, atomic writes, snapshots, and reset behavior to a main-side fork store. Do not copy its standalone `userData` layout unchanged.
- `src/shared/contracts.ts`: reuse guide/visit/item and checklist domain concepts only. Do not port `CompanionApi`, NDJSON integration snapshots, app info, or preload operations.
- `src/renderer/App.vue`: port observable navigation, state, accessibility, confirmation, and failure behavior, not its full-window layout or standalone status bar.
- `tests/guideLoader.test.ts`, `tests/checklistStore.test.ts`, and relevant zone/character cases: port anonymized behavioral tests to the fork's test locations and module conventions.

### New guide-owned modules

Create a small cohesive module under `renderer/src/web/acts-guide/`:

- `WidgetActsGuide.vue`: widget metadata and presentation composition;
- `settings-acts-guide.vue`: settings/reset entry only if keeping resets in the widget would conflict with EE2 settings behavior;
- `guide.ts` or equivalent: runtime content types, validation, and localization;
- `state.ts` or equivalent: reactive selection and checklist coordination without filesystem access;
- `content/act-01.json`: bundled guide data;
- focused tests colocated or placed according to existing renderer Vitest discovery.

Create `main/src/host-files/ActsGuideStore.ts` for validated, serialized, atomic persistence under the fork's existing application data directory, in a clearly named guide-owned file. Add only narrow typed request/event operations needed by the widget. Do not expose generic filesystem access or arbitrary IPC forwarding.

The exact split of small pure helpers may follow EE2 conventions; do not add a router, global store library, schema package, generic plugin framework, or second client-log parser.

### Integration and data flow

1. `GameLogWatcher` continues sending lines to `OverlayWindow`; no watcher change is needed for baseline migration.
2. `useClientLog()` retains its existing XP state and NDJSON generation. Add only guide-specific current-zone-known and active-character reactive state, populated from existing parsed events. Do not change `areaLevel`, `playerLevel`, or existing zone defaults used by XP Tracker.
3. `WidgetActsGuide.vue` reads validated static content and guide state, matches zones through the pure helper, and sends only narrow mutations to the main-owned store.
4. Main validates character/guide/item IDs and requested mutations against known state/content before writing. Publish snapshots only after successful writes and suppress stale async responses after a character switch/reset.
5. Store writes use a same-directory temporary file and rename, serialized operations, runtime schema validation, and non-destructive error handling equivalent to the prototype. EE2 config and NDJSON files are never modified by the guide.
6. Add an EE2 config migration at the next version that inserts the default `acts-guide` widget for existing users. New installs receive it from the registry. Do not change unrelated config fields or assume `wmId` equals an array index; follow the existing max-ID migration pattern.

### Ordered work plan

1. Create the fork-local `specs/` documentation root and copy/adapt the Acts Guide instructions, roadmap, specifications, journals, and user guide there without changing EE2's `docs/`. Inspect fork test discovery, config migration, Host request/event support, main persistence paths, and packaging; record any material contradiction before coding.
2. Port guide content, pure validation/localization/matching, and their focused tests.
3. Add nullable guide zone and three-event character state to `useClientLog()` with regression tests proving existing XP and exported event behavior remains intact.
4. Implement the main-side checklist store, narrow typed operations, validation, serialization, failure handling, and reset scopes. Automated main-process store tests are explicitly deferred because the main package has no test runner and this baseline adds no new dependency; cover the flow with renderer/fixture and real persistence checks instead.
5. Implement the widget, settings entry, registry/config migration, localization, navigation, status states, checkboxes, and confirmations.
6. Run focused tests, then both packages' typecheck/lint/format/tests/build and main packaging. Exercise real widget interactions and persistence with anonymized events and a disposable data location.
7. Perform targeted visual inspection of the actual EE2 overlay and regression smoke-test XP Tracker and unrelated widget opening. Request real-game user validation.
8. Review with `ponytail-review`, update the integrated user guide/roadmap, report unverified scenarios, and request approval. Do not mark done before approval.

## 4. Acceptance and verification

- [x] The EE2 widget menu opens one Acts Guide overlay widget; positioning, visibility, settings, restart restoration, and existing widget behavior work without a companion process.
- [x] The bundled guide contains the same 9 ordered visits and 13 stable items as the verified prototype, with Russian/English text and per-field English fallback.
- [x] Invalid JSON structure, unsupported schema, duplicate IDs, missing English, invalid collections, and unknown optional fields behave as tested in the prototype; errors identify content/entity context and do not crash EE2.
- [x] Startup shows unknown zone rather than assuming `G1_1`. New valid zones select the first exact ID/alias match; repeated zones, manual navigation, and unmatched zones follow the functional rules.
- [x] Only the three supported newly parsed character events enable the correct character's checklist. Unknown character is read-only and does not expose another character's marks.
- [x] Completion/uncompletion, restart, character switching, scoped resets, cancellation, damaged-data blocking, and explicit all-character recovery match the prototype behavior.
- [x] Mutations are validated and serialized; failed reads/writes never show false success or silently replace damaged data. Guide state is separate from EE2 widget configuration and bundled content.
- [x] No NDJSON export or Library alpha is needed for zone/checklist behavior, and no standalone Electron/preload/discovery/watcher code is imported into the fork.
- [x] Existing XP Tracker player/area behavior and existing client-log event generation pass focused regression tests. Price check and other unrelated EE2 features receive build and smoke regression checks.
- [x] Renderer and main typecheck, lint, Prettier check, production builds, and applicable renderer tests pass; main packaging succeeds.
- [x] The packaged fork opens and operates the guide from a clean test location without either source checkout or a development server. It uses a disposable test configuration rather than overwriting the user's real installation.
- [x] Real-game zone changes, three character-bearing events, overlay usability, restart, and existing XP/price-check smoke scenarios are explicitly listed for user validation and remain unverified until performed.

## 5. Decisions and dependencies

- Agreed architecture and ownership: `AGENTS.md`, `SOL-004`, `SOL-008`, and `SOL-010`.
- The implementation repository is editable, but installed EE2 and publication remain untouched without approval.
- Existing EE2 parser events are sufficient for baseline zone and legacy character behavior. Their limited timeliness is deliberately not hidden.
- Static imports bundle content into the renderer; there is no arbitrary content path or runtime guide-code execution.
- Existing standalone progress migration is excluded because no compatible character/session transfer has been requested or verified.
- Public updater/repository identity is excluded and handled by specification 009 before distribution.
- Open questions: none for this baseline. A discovered absence of required EE2 request/persistence capability must be resolved with the smallest typed extension, not a generic channel; material architecture changes require re-approval.

## Completion report

Implemented the integrated baseline in the fork: guide content/validation/matching, independent zone and normalized character state, narrow IPC, atomic main-side persistence, widget/settings/config migration, and English/Russian UI. Fork documentation and the integrated user guide are under `../Exiled-Exchange-2/specs/`.

Verified: both packages' typecheck, lint, and production builds; focused content and client-log tests; real filesystem fixtures for set/restart/load/reset and damaged-data preservation/recovery; migration-scoped Prettier checks with existing line endings preserved. Full renderer suite after the required asset-index generation: 533 passed, 2 skipped, and one pre-existing `FullCampaign.txt` failure. The isolated failure reproduces at `specs/web/client-log.test.ts:792`: `Host.sendEvent` is never called because the fixture produces no recognized events. The unrelated parser was not changed. Main-process automated tests are deferred by user decision (TODO-004).

`npm run package` completed successfully on the current Windows account, producing NSIS and portable executables; the earlier `winCodeSign` symbolic-link failure did not recur. The portable executable was copied to a clean location and run without a development server, with updater disabled and an explicit disposable `--user-data-dir`. Its EE2 configuration, anonymized `Client.txt`, and `acts-guide.json` were confined to that test profile.

Targeted inspection of the real overlay verified startup unknown/read-only state, all 9 visits and 13 items, manual navigation, scrolling, checkbox persistence, reset confirmations, and Acts Guide settings. Anonymized fixture events verified exact ID/alias matching, repeated zones and towns, unmatched zones, level-up/permanent-bonus/player-death identity, character switching, restart restoration only after a new character event, and guide/character/all-character reset scopes. XP Tracker updated from fixture level-ups, price check opened and parsed a known `Divine Crown`, and the unrelated Map rolling widget opened. No migration regression was found.

The user subsequently confirmed the real-game validation: actual zone transitions including repeated towns and unmatched zones; genuine level-up, permanent-bonus, and death events for character identification; overlay usability while playing; persistence across a real application restart; and in-game XP Tracker, price-check, and unrelated-widget smoke checks. Explicit approval was received on 2026-11-27, and the specification is complete.
