# 006 — Prompt character identity

- **Status:** done
- **Created:** 2026-11-27
- **Approved:** 2026-11-27
- **Completed:** 2026-11-27
- **MVP stage:** 2

## 1. Goal and scope

Remove the integrated baseline's late-character-identification limitation while preserving XP Tracker, NDJSON export, and unrelated log behavior.

The user's real `Client.txt` demonstrates that login/character selection and zone generation do not contain the character name. A local-chat message does contain the exact character name in the form `CharacterName: message`. Use a one-time EE2 identity message as the prompt evidence instead of guessing from other events.

Relogin, restart, and export reliability work is deferred until a concrete reproducible case is available.

## 2. Functional behavior

- After a zone finishes loading, if character identity is unknown, send one local-chat message in the form `Exiled Exchange 2 initialized: <cryptographically random per-login code>` through EE2's existing chat-input mechanism. The readable prefix explains the visible message; the unique code prevents false matches.
- Send only while the game window is active. Do not retry on every zone transition or send messages while the character is already known.
- Parse only messages with EE2's reserved identity-token shape as candidate identity events. Accept identity only when the complete token matches the outstanding token exactly; trim and preserve the case-sensitive character name.
- Keep the checklist read-only and character unknown whenever evidence is insufficient. Ignore other players, NPC dialogue, global/party/guild/trade/whisper messages, malformed tokens, and stale tokens.
- Keep the existing `level-up`, `permanent-bonus`, and `player-death` events as valid identity evidence.
- Clear event-derived identity and the outstanding token when `[SCENE] Set Source [(unknown)]` demonstrates a return to character selection. Ordinary zone changes and focus changes preserve identity.
- Unknown, malformed, duplicated, or out-of-order identity input remains nonfatal and cannot invent identity state.
- The guide still does not depend on NDJSON. Candidate identity events use the existing typed event/export path; unrelated chat is not exported.

### Non-goals

- No process memory, internal game APIs, account inference, fuzzy character names, manual profile manager, or gameplay automation beyond the user-visible identity message approved for this stage.
- No broad rewrite of the EE2 parser/watcher, relogin/restart/export reliability changes, unrelated bug fixes, automatic checklist rules, diagrams, or release work.

## 3. Technical approach

- Inspect `renderer/src/web/client-log/client-log.ts`, `client-log-parser.ts`, `ipc/types.ts`, and the existing main-process chat-input path.
- Add typed loading-complete and candidate character-identity events additively without changing existing event payloads.
- Trigger the identity message on the demonstrated `[LOADING SCREEN] ... Duration = ...` line, not on zone generation before chat is ready.
- Reuse `typeInChat` and clipboard throttling. Guard automatic input with the main process's game-window active state.
- Generate the complete token in renderer state and require an exact match before updating `activeCharacter`. Use `[SCENE] Set Source [(unknown)]` only to invalidate identity, never to infer it.
- Preserve pure parser behavior, existing game-version handling, and all existing consumers.

Work order: record the real local-chat evidence; add parser/event/state support and the guarded chat action; test existing consumers; run full fork checks and packaged real-game validation.

## 4. Acceptance and verification

- [x] A verified loading-complete flow sends one identity message only when identity is unknown and the game is active, then selects only the character whose local-chat response contains the exact outstanding token.
- [x] Repeated zone loads and duplicate responses do not send extra messages or incorrectly change identity; a character-selection transition permits one new message.
- [x] Startup or transitions without sufficient evidence remain unknown/read-only; no stale or previous character is presented as current.
- [x] Other chat channels, NPC dialogue, ordinary local chat, malformed tokens, stale tokens, and near misses cannot identify a character.
- [x] Existing `level-up`, `permanent-bonus`, and `player-death` identity still works, with explicit duplicate/order/lifecycle behavior.
- [x] Parser tests use anonymized demonstrated line shapes and cover valid responses, near misses, malformed input, and applicable game-version behavior.
- [x] XP Tracker level/area calculations and state transitions, zone selection, and existing NDJSON event generation pass regression tests.
- [x] Both packages pass typecheck, lint, builds, and packaging; the user approved the packaged fork's real-game identity flow. The full renderer suite has one pre-existing unrelated fixture failure, recorded in TODO-006.

## 5. Decisions and dependencies

- Depends on approved and completed specification 005.
- Real evidence: `Client.txt`, 2026-11-27. Login and zone-generation sequences contain no character name; local chat contains `CrimsonDead_Warashta: 1`, and the later level-up event confirms the same exact name.
- Shared-change boundaries and consumer invariants are defined in `AGENTS.md`; prompt evidence replaces only SOL-008's limited detection mechanism, not per-character isolation.
- Relogin/restart/export defects remain in `TODO.md` until a concrete reproducible case is supplied. Any other unrelated defect goes to `TODO.md`.

## Completion report

Completed 2026-11-27 with explicit user approval. The user validated real-game character identification and switching, confirmed that repeated zone loads send no extra identity messages, and approved the readable `Exiled Exchange 2 initialized: <unique code>` message.

Renderer and main typecheck, lint, and builds passed; main packaging passed. Four focused character-identity and guide-zone tests passed. The full renderer run passed 536 tests, skipped 2, and retained the pre-existing unrelated `Should parse full campaign client log` fixture failure, now tracked as TODO-006. Portable artifact: `main/dist/Exiled Exchange 2 0.16.3.exe`.
