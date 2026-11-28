# 010 — Startup character identification

- **Status:** in-progress
- **Created:** 2026-11-27
- **Approved:** 2026-11-27
- **Completed:** pending
- **MVP stage:** 2 follow-up

## 1. Goal and scope

Identify the character when EE2 starts after the game has already loaded, instead of waiting for another zone transition. Preserve exact token evidence, per-character isolation, existing identity events, and the prohibition on guessing.

## 2. Functional behavior

- Client-log initialization automatically requests character identity when it is unknown; `loading-complete` remains an additional trigger.
- Main sends the visible local-chat message immediately only while the game is active. Otherwise it retains one pending message and sends it on the next game activation.
- Repeated triggers coalesce into one pending main-process message. While identity remains unknown, a later `loading-complete` may resend the same outstanding UUID so an unanswered attempt does not permanently block identification.
- Only a complete exact response to the outstanding UUID establishes identity. Existing level-up, permanent-bonus, and death evidence remains valid.
- Once identity is established by any supported evidence, cancel a matching unsent message. Returning to character selection also cancels it and invalidates the outstanding token.
- No manual identify button, manual character entry, automatic focus stealing, timeout spam, old-log replay, or additional chat messages after identity is known.

## 3. Technical approach

- Extract a small renderer `requestIdentity()` helper in `useClientLog()`, call it during state initialization and from loading-complete, and reuse the existing token until resolution/invalidation.
- Extend the existing typed user action with token-specific cancellation. Main keeps only the latest pending token text.
- On game activation, flush the pending message through the existing `typeInChat` path after the normal shortcut focus handling. Clear it before sending to prevent re-entrant duplicates.
- Keep parser contracts and NDJSON event shapes unchanged.
- Add renderer tests for startup, coalescing, same-token loading retry, exact response, other-event cancellation, and character-selection invalidation. Verify main focus deferral in the packaged application because main has no approved test runner.

## 4. Acceptance and verification

- [ ] Starting EE2 mid-zone produces one automatic request without waiting for a new zone.
- [ ] Inactive game defers the request; activation sends exactly one pending message, with no duplicates from repeated triggers.
- [x] An unanswered attempt can be retried with the same UUID on loading-complete; a matching response identifies the character and stops further messages.
- [x] Other identity evidence and character selection cancel unsent messages. Unknown/read-only and exact per-character isolation remain intact.
- [x] Focused client-log tests, full regression checks, builds, and packaging pass, excluding only the already documented unrelated TODO-006 failure.
- [ ] User validates active-at-startup, deferred-focus, and real mid-zone identification in the packaged application.

## 5. Decisions and dependencies

- Approved by the user on 2026-11-27: automatic deferred delivery only; explicitly no manual button.
- Extends specifications 006 and SOL-011 without changing their evidence rules. Specification 007 remains independently in progress.
- Main-process focus behavior requires real verification under the existing TODO-004 test-runner limitation.

## Completion report

Implemented on 2026-11-27: automatic startup requests when Client Log reading is enabled, same-UUID loading retries, a single main-process deferred message on game activation, and token-specific cancellation after other identity evidence or character selection. No manual control was added.

Verified: focused startup/identity tests, renderer and main builds and lint, and Windows NSIS/portable packaging. Full renderer result: 545 passed, 2 skipped, and the previously recorded unrelated TODO-006 failure.

Pending: real-game startup with an already active window, deferred delivery after focus, and mid-zone identity confirmation. The specification remains in progress pending explicit user approval.
