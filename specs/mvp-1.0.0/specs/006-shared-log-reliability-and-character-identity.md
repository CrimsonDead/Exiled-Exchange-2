# 006 — Shared log reliability and prompt character identity

- **Status:** draft
- **Created:** 2026-11-27
- **Approved:** pending
- **Completed:** pending
- **MVP stage:** 2

## 1. Goal and scope

Remove the integrated baseline's late-character-identification limitation and address only demonstrated client-log lifecycle defects that affect the guide or existing EE2 consumers. Preserve XP Tracker, NDJSON export, and unrelated log behavior.

This stage starts with reproduction and root-cause evidence. It does not assume that the reported NDJSON relogin symptom originates in NDJSON itself: the cause may be in file watching, reading, parsing, renderer state, or writing.

## 2. Functional behavior

- Identify the active character promptly when a real login or character-selection log line contains sufficient, demonstrated identity evidence.
- Keep the checklist read-only and character unknown whenever evidence is insufficient. Never reuse the last character after a lifecycle transition that invalidates identity.
- Keep the existing three character-bearing events as valid identity evidence. Define ordering and same-character behavior consistently with the integrated baseline.
- Ensure log reading survives demonstrated relogin/restart/file lifecycle scenarios without silently stopping zone, XP, guide, or export updates.
- Unknown, malformed, partial, split UTF-8, duplicated, or out-of-order input remains nonfatal and cannot invent identity or zone state.
- The guide still does not depend on NDJSON. Export is repaired only to the extent a shared root-cause fix is justified by reproduced behavior.

### Non-goals

- No process memory, internal game APIs, account inference, fuzzy character names, manual profile manager, or gameplay automation.
- No broad rewrite of the EE2 parser/watcher, unrelated bug fixes, automatic checklist rules, diagrams, or release work.

## 3. Technical approach

Target `../Exiled-Exchange-2`:

- Inspect `main/src/host-files/GameLogWatcher.ts`, `FileWriter.ts`, `main/src/main.ts`, `renderer/src/web/overlay/OverlayWindow.vue`, `renderer/src/web/client-log/client-log.ts`, `client-log-parser.ts`, and `ipc/types.ts`.
- Reproduce the relogin/export symptom using anonymized real line shapes and controlled file lifecycle tests before editing shared code. Record the confirmed root cause in `ISSUES.md` after resolution.
- Make the smallest root-cause fix at the shared layer responsible for the failure. If chunking/lifecycle handling is implicated, preserve incomplete trailing lines and split UTF-8, reset state on truncation/replacement, and avoid overlapping reads. Do not copy the standalone NDJSON watcher wholesale.
- Add a new typed character/login event only after the user supplies or validates an anonymized real log sequence proving the character name. Extend the existing discriminated union additively and expose it through `useClientLog()` without changing existing event payloads.
- Keep parser logic pure and version/dialect handling consistent with EE2. Do not use NPC names, zone names, or `game-start` alone as identity evidence.
- Explicitly define which lifecycle events clear character identity and which transient read errors preserve it. Apply the same rules to all consumers of the new state.

Work order: reproduce and test the defect; implement the minimal shared fix; verify the real identity line; add its parser/event/state support; test all consumers; run full fork checks and packaged real-game validation.

## 4. Acceptance and verification

- [ ] A deterministic regression test reproduces each fixed relogin/lifecycle defect before its fix and passes afterward; the confirmed cause is recorded.
- [ ] New zone and relevant character events continue after relogin/restart scenarios without restarting EE2; NDJSON export remains correct where the shared fix affects it.
- [ ] A verified login/character-selection sequence identifies the exact active character promptly and selects only that character's saved progress.
- [ ] Startup or transitions without sufficient evidence remain unknown/read-only; no stale or previous character is presented as current.
- [ ] Existing `level-up`, `permanent-bonus`, and `player-death` identity still works, with explicit duplicate/order/lifecycle behavior.
- [ ] Parser tests cover the new line, near misses, malformed/partial/split UTF-8 input, unknown lines, and applicable game-version behavior using anonymized fixtures.
- [ ] XP Tracker level/area calculations and state transitions, zone selection, and existing NDJSON event generation pass regression tests.
- [ ] Both packages pass typecheck, lint, format, tests, and builds; the packaged fork passes a user-performed real login, character switch, relogin, XP Tracker, guide, and export scenario.

## 5. Decisions and dependencies

- Depends on approved and completed specification 005.
- Shared-change boundaries and consumer invariants are defined in `AGENTS.md`; prompt evidence replaces only SOL-008's limited detection mechanism, not per-character isolation.
- Requires the user's real game for final evidence and validation. If no sufficient character line exists, mark the identity criterion blocked/unverified and obtain an explicit product decision; do not substitute guessing.
- Any discovered unrelated defect goes to `TODO.md`.
- Open question to resolve before implementation approval: which anonymized real login/character-selection lines are available as evidence. The rest of the lifecycle diagnosis does not presume an answer.

## Completion report

Pending evidence, implementation, verification, and explicit user approval.
