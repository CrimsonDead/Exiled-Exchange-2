# 007 — Evidence-based automatic checklist completion

- **Status:** draft
- **Created:** 2026-11-27
- **Approved:** pending
- **Completed:** pending
- **MVP stage:** 3

## 1. Goal and scope

Add validated automatic rules for selected Act 1 checklist items in the integrated EE2 widget. An item completes automatically only when an existing, sufficiently specific client-log event proves the configured condition. Manual completion remains universally available and completion source is visible and persisted.

Start with the smallest useful rule/content set justified by verified events. Do not claim generic quest, boss, pickup, chest, or dialogue detection without evidence.

## 2. Functional behavior

- Guide items may declare an optional automatic rule referencing stable event/condition data.
- A matching event marks the item automatic; a similar event missing a required zone, NPC, bonus, node, level, or other configured value does nothing.
- Manual and automatic completion are distinguishable in the UI and saved state. The user can manually complete/uncomplete every item; specification approval must confirm whether manual uncompletion of an automatic item suppresses later identical replay or merely clears it until new evidence.
- Duplicate/replayed events are idempotent. Older or out-of-order events cannot overwrite newer character/guide state.
- Character switching, reset, damaged persistence, and unknown identity retain the baseline guarantees. Automatic events never enable editing or apply marks to an unknown character.
- Invalid rules produce actionable content errors without crashing EE2 or disabling manual browsing.

### Non-goals

- No OCR, memory reading, image recognition, generic quest inference, remote scripts, user-authored executable rules, or new log parser events unless separately approved under specification 006 boundaries.
- No automatic reset, route optimization, archived sessions, or rule editor UI.

## 3. Technical approach

- Extend `renderer/src/web/acts-guide/content/act-01.json` and the guide validator with a small discriminated rule schema using existing `ipc/types.ts` event names and stable fields.
- Put pure rule evaluation in the guide module, outside Vue and the shared parser. Pass validated parsed events from `useClientLog()` into guide state.
- Extend the main-owned checklist schema/version with explicit completion source and deliberate migration of existing boolean/item-ID progress. Preserve unknown-field tolerance and non-destructive validation.
- Route automatic and manual changes through the same narrow validated store operations. Serialize mutations and prevent stale async responses after switches/resets.
- Use only verified event payloads from EE2's parser; add focused tests for each configured guide item and insufficient near-match events.

Work order: choose and approve concrete initial item/event mappings; implement schema/migration and pure evaluator; coordinate persisted mutations; add source UI; run replay, identity, reset, persistence, and full fork regression checks.

## 4. Acceptance and verification

- [ ] Every configured rule is represented by focused sufficient/insufficient event tests and matches only its intended item.
- [ ] Automatic and manual completion sources survive restart and are visibly distinguishable.
- [ ] Manual completion/uncompletion remains available for every item, with replay behavior explicitly tested according to the approved decision.
- [ ] Duplicate, delayed, and out-of-order events do not create unintended changes or cross character/guide boundaries.
- [ ] Invalid rules identify their guide/item/path and remain nonfatal; unknown compatible fields do not crash loading.
- [ ] Existing progress migrates without loss or false automatic attribution; reset and damaged-data behavior remain intact.
- [ ] Full fork checks and packaging pass; real-game validation covers each initial automatic rule and a manual override.

## 5. Decisions and dependencies

- Depends on specifications 005 and, for any newly required evidence, 006.
- Reuses `SOL-004`, `SOL-011`, `SOL-010`, and the integrated store/content modules.
- Blocking decision before approval: select the concrete initial item-to-event mappings and manual-uncompletion/replay semantics from verified guide content. No automatic behavior is authorized by this draft alone.
- Open questions: none beyond that explicit content/product decision.

## Completion report

Pending implementation, verification, and explicit user approval.
