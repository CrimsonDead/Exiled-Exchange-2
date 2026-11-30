# 007 — Evidence-based automatic checklist completion

- **Status:** in-progress
- **Created:** 2026-11-27
- **Approved:** 2026-11-27
- **Completed:** pending
- **MVP stage:** 3
- **Note:** The fixed-filename rule for the content override is partially superseded by `011-single-file-acts-content.md`.

## 1. Goal and scope

Add user-editable, declarative automatic completion to the integrated Act 1 guide. A configured item completes only when a supported parsed client-log event proves its condition. The bundled guide remains the default, while an optional local replacement lets the user change guidance and rule assignments without modifying EE2.

The initial bundled rules cover Beira's verified cold-resistance reward and arrival in The Grim Tangle. All other bundled items are non-checklist guidance. Support exactly `permanent-bonus` and `load-zone` rules initially; do not infer generic quest, boss, pickup, chest, dialogue, waypoint, checkpoint, or portal completion.

## 2. Functional behavior

- The bundled guide remains `renderer/public/data/acts-guide/act-01.json`. An optional `apt-data/acts-guide/act-01.json` under EE2's user-data directory replaces it completely; there is no merge.
- Missing override uses the bundled guide. Malformed/unreadable JSON reports its path and error and falls back to the bundled guide. Guide content loads at startup and on an explicit reload action; filesystem watching is not included.
- Guide schema version 2 adds optional item `autoComplete` rules. Version 1 remains accepted. Supported rules are discriminated by `event`:
  - `permanent-bonus`: exact `permanentBonus`, optional `zone`; active character must exactly match the event character after the parser's existing normalization.
  - `load-zone`: exact `zone`, matched case-insensitively against the configured guide zone ID or aliases.
- No executable scripts, arbitrary regular expressions, generic expression language, remote rules, or new parser events are allowed.
- Users may edit text, translations, visits, ordering, IDs, and supported rules. Stable item IDs preserve progress. Unknown saved item IDs are retained and ignored by content that no longer uses them.
- Only items with valid `autoComplete` rules display checkboxes. Other items are plain guidance and have no manual completion state. Automatic items remain manually checkable and uncheckable.
- Completion sources are `manual`, `automatic`, and persisted `manual-override`. Automatic evidence fills an empty state and is idempotent. Manual completion remains manual; manual uncompletion stores `manual-override` and suppresses later identical evidence until reset.
- Automatic events never establish identity or modify an unknown character. Duplicate/replayed events do not undo manual choices or cross character/guide boundaries.
- Invalid item rules produce guide/item/path-specific warnings, remove only that item's checkbox/automation, and leave its text browsable. Structural content errors use the bundled fallback when an override is involved.

### Non-goals

- No OCR, memory reading, image recognition, generic quest inference, rule editor UI, import/export UI, automatic file watching, or automatic reset.
- No new log parser events. Additional event types require separate demonstrated evidence and approval.

## 3. Technical approach

- Extend the IPC contracts with a narrow custom-content request/response. Main reads only the fixed override filename under `app.getPath("userData")/apt-data/acts-guide/`; no arbitrary path access is exposed. Renderer fetches and validates the bundled fallback.
- Extend `renderer/src/web/acts-guide/guide.ts` with schema 2 validation and nonfatal per-item rule diagnostics. Keep structural validation fatal for the selected content source.
- Add a pure rule evaluator in the guide module. Expose newly parsed events from `useClientLog()` after its existing state updates, then evaluate them in `useActsGuide()` with active character and current guide zone context.
- Add the two initial rules to bundled Act 1 content. Use exact verified bonus text `+10% to [Resistances|Cold Resistance].` in `g1_2`, and `load-zone` for `g1_6`.
- Migrate `ActsGuideStore` persistence from schema 1 `completedItemIds` to schema 2 per-item source records. Existing IDs migrate as `manual`, never retroactively automatic. Accept schema 1 and 2, preserve unknown fields' existing tolerance where practical, retain unknown item IDs, and remove the hard-coded bundled item whitelist.
- Route manual and automatic changes through the existing serialized store operation. Keep request IDs and character/guide switching protections. Return explicit item sources in snapshots.
- Update the widget to distinguish guidance from checklist items, display source/override warnings, and provide a reload-guide action.
- Document the override location, schema, stable IDs, supported rules, and fallback behavior in the user guide.

Work order: content IPC and validation; pure evaluator and bundled rules; persistence migration and state/UI; focused tests; full fork checks and packaged verification.

## 4. Acceptance and verification

- [ ] Missing, valid, malformed, and unreadable overrides follow the specified bundled/custom behavior; reload picks up an edited replacement without arbitrary file access.
- [x] Both bundled rules have focused sufficient/insufficient tests. Beira requires exact character, bonus, and zone; arrival matches only The Grim Tangle.
- [x] A custom valid rule on a custom item works; invalid rules identify their item/path and remain nonfatal.
- [ ] Only automatic items have checkboxes. Manual, automatic, and manual-override states survive restart and are visibly distinguishable. Automated IPC/source tests pass; visual and restart validation remains.
- [x] Duplicate/replayed events are idempotent; manual override suppresses re-completion until reset. Unknown identity and character switching retain baseline isolation.
- [ ] Schema 1 progress migrates without loss or false automatic attribution; unknown IDs and reset/damaged-data behavior remain intact.
- [ ] Existing client-log consumers and guide tests pass, followed by full fork checks and packaging. Focused checks, builds, lint, and packaging pass; the full renderer run has only the pre-existing TODO-006 failure.
- [ ] Real-game validation covers Beira, The Grim Tangle arrival, manual override, and a user-edited guide reload.

## 5. Decisions and dependencies

- Approved by the user on 2026-11-27, including checkbox removal from non-automatic items and editable declarative rules.
- The bundled default includes Beira and The Grim Tangle arrival. Arrival deliberately proves destination, not checkpoint usage.
- Manual uncompletion persists as `manual-override`; later identical evidence does not restore the check until reset.
- Depends on specifications 005 and 006 and reuses SOL-004, SOL-010, and SOL-011.
- Main-process automated persistence tests remain limited by the deferred test-runner decision in TODO-004; use renderer tests and real persistence verification without adding a new dependency.

## Completion report

Implementation completed on 2026-11-27: fixed-path custom content loading and reload, schema 2 declarative rules, two bundled automatic items, explicit completion sources with schema 1 migration, manual override, checkbox-free guidance, localization, tests, and user documentation.

Verified: 14 focused Acts Guide tests; main/renderer type checks, lint, and production builds; Windows NSIS and portable packaging. Full renderer result after specification 010: 545 passed, 2 skipped, and the previously recorded unrelated TODO-006 full-campaign assertion failure.

Pending: real-game Beira and Grim Tangle events, manual override, custom-guide reload, visual/restart persistence validation, and explicit user approval. The specification remains in progress until those checks pass.
