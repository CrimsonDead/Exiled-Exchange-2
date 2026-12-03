# Solutions

This journal records durable project decisions, not routine task activity. Use this index to read only entries relevant to the current task.

## Index

- SOL-001 — Desktop stack and packaging
- SOL-002 — Process isolation and internal transport
- SOL-003 — NDJSON as the primary EE2 integration
- SOL-004 — Local guides and deliberate checklist state
- SOL-005 — Regular window before overlay
- SOL-006 — Release-scoped roadmaps and specifications
- SOL-007 — Installed EE2 configuration location
- SOL-008 — Character-scoped checklist identity
- SOL-009 — Context-efficient task workflow
- SOL-010 — Integrated EE2 fork and distribution
- SOL-011 — Prompt character identity from local chat
- SOL-012 — Deferred startup character identification

## Entry format

Add a new entry for each consequential decision. Use sequential IDs and English text. Do not erase history: mark a replaced decision `superseded` and link the replacement.

```text
## SOL-NNN — Short title
- Date: YYYY-MM-DD
- Status: accepted | superseded
- Source: user | agent | joint
- Related spec: path or none
- Context: problem and constraints.
- Decision: chosen behavior or architecture.
- Alternatives: meaningful rejected options, or none.
- Consequences: benefits, costs, compatibility, and follow-up.
```

## SOL-001 — Desktop stack and packaging

- **Date:** 2026-08-02
- **Status:** superseded by SOL-010
- **Source:** user
- **Related spec:** none
- **Context:** The companion needs portable file watching, persistent state, desktop-window integration, and an eventual overlay. Its source should remain understandable alongside EE2.
- **Decision:** Use Electron 40, Node 24, strict TypeScript, Vue 3 SFCs, Vite 5, Tailwind CSS 3, esbuild for main, electron-builder, Vitest, and npm with a committed lockfile. Produce a Windows portable artifact first.
- **Alternatives:** A browser-only UI would require an extra local service and runtime. A smaller non-Electron runtime was not preferred over stack similarity and desktop capabilities.
- **Consequences:** Electron's download size is accepted. Installation must remain copy-and-run without Node, npm, or EE2 sources. Exact versions and commands must be established during scaffolding.

## SOL-002 — Process isolation and internal transport

- **Date:** 2026-08-02
- **Status:** superseded by SOL-010
- **Source:** user
- **Related spec:** none
- **Context:** Main needs filesystem and window access; renderer must remain constrained. EE2's own transport can divert messages to a new WebSocket client.
- **Decision:** Separate main, preload, renderer, and shared contracts. Use narrow typed Electron IPC through `contextBridge`; keep all filesystem access in main and do not start a companion HTTP/WebSocket server.
- **Alternatives:** EE2-style internal HTTP/WebSocket transport and unrestricted renderer filesystem access were rejected.
- **Consequences:** Contracts require runtime validation. Generic file access and arbitrary IPC forwarding are prohibited.

## SOL-003 — NDJSON as the primary EE2 integration

- **Date:** 2026-08-02
- **Status:** superseded by SOL-010
- **Source:** user
- **Related spec:** none
- **Context:** EE2 exports documented structured events but can truncate or replace the file. Its internal socket is unstable and not transparently read-only.
- **Decision:** Consume `client-log.ndjson` in main with bounded incremental reading, robust file lifecycle handling, and explicit disconnected/stale/unknown states. Keep optional raw-log or EE2-socket adapters separate and out of initial scope.
- **Alternatives:** EE2's internal socket and direct `Client.txt` parsing are not default integrations.
- **Consequences:** EE2 export must be enabled. Tests must cover chunking, UTF-8 boundaries, malformed data, truncation, replacement, recreation, and unordered/unknown events.

## SOL-004 — Local guides and deliberate checklist state

- **Date:** 2026-08-02
- **Status:** accepted
- **Source:** user
- **Related spec:** none
- **Context:** Guides must be editable without application code, while completion must not leak into unrelated runs.
- **Decision:** Use versioned local JSON with stable IDs and safe local image references. Store mutable state separately using explicit character/session/guide identity. Support manual completion universally and automatic completion only for sufficient documented event payloads.
- **Alternatives:** Executable guide scripts, bundled mutable state, and inferred quest completion were rejected.
- **Consequences:** Runtime schema validation, migration policy, safe path resolution, and deliberate reset behavior are required.

## SOL-005 — Regular window before overlay

- **Date:** 2026-08-02
- **Status:** superseded by SOL-010
- **Source:** user
- **Related spec:** none
- **Context:** The core guide must work before desktop overlay complexity is introduced.
- **Decision:** Start with a compact dark regular window. Add always-on-top behavior, configurable hotkeys, click-through, focus handling, and persistent geometry only afterward.
- **Alternatives:** Building the overlay first or embedding into EE2 was rejected.
- **Consequences:** Initial verification is simpler. Later overlay work must handle focus, displays, and recovery without stealing game input unexpectedly.

## SOL-006 — Release-scoped roadmaps and specifications

- **Date:** 2026-08-02
- **Status:** accepted
- **Source:** user
- **Related spec:** none
- **Context:** The project needs a visible MVP plan without creating all task specifications before their requirements are relevant.
- **Decision:** Keep each release roadmap in its own `docs/<release>/` directory and its task specifications in that directory's `specs/` subdirectory. Start with `docs/mvp-1.0.0/MVP.md`; share `docs/SPEC_TEMPLATE.md` across releases and create specifications only as stages are prepared.
- **Alternatives:** One global specification directory and upfront specification of every roadmap stage were rejected.
- **Consequences:** Roadmaps define scope and ordering but not implementation authorization. Roadmap tables link specifications and track their approval status.

## SOL-007 — Installed EE2 configuration location

- **Date:** 2026-11-26
- **Status:** superseded by SOL-010
- **Source:** user
- **Related spec:** docs/mvp-1.0.0/specs/done-003-ndjson-integration-and-current-zone-selection.md
- **Context:** The approved discovery path did not match the actual Windows installation verified on the development machine.
- **Decision:** Discover EE2 only through `%APPDATA%/exiled-exchange-2/apt-data/config.json`; do not retain the unverified `Exiled Exchange 2` directory as a fallback. Manual NDJSON selection remains the recovery path for nonstandard installations.
- **Alternatives:** Supporting both directory names was rejected because the old name had no verified installation basis.
- **Consequences:** Automatic discovery matches the known installation without speculative compatibility behavior. Other layouts require manual selection.

## SOL-008 — Character-scoped checklist identity

- **Date:** 2026-11-26
- **Status:** superseded by SOL-011
- **Source:** user
- **Related spec:** docs/mvp-1.0.0/specs/done-004-manual-checklist-persistence-and-reset.md
- **Context:** `load-zone` has no character identity, and checklist progress must not leak between characters or project runs.
- **Decision:** Detect the active character only from newly appended `level-up`, `permanent-bonus`, and `player-death` events with valid `charName`. Keep one continuing active session per exact trimmed case-sensitive character name, disable editing until identification, and clear event-derived identity on source/file lifecycle invalidation.
- **Alternatives:** Manual session names, a profile manager, shared unknown-character progress, and new sessions on `game-start` were rejected.
- **Consequences:** Startup and file recreation may require waiting for a supported event before editing. Progress survives restarts without session management UI; league/account disambiguation and archived sessions are not provided.

## SOL-009 — Context-efficient task workflow

- **Date:** 2026-11-27
- **Status:** accepted
- **Source:** joint
- **Related spec:** none
- **Context:** Global instructions, repeated specification sections, and mandatory duplicate reviews consumed tokens before source-code work began.
- **Decision:** Keep root instructions compact, place subsystem requirements in nested `AGENTS.md` files, use task-specific specifications, read relevant solution entries by index, and reserve separate audits, Ponytail reviews, and portable checks for changes where they add value. Keep repeatable automated and fixture-based verification with the agent; delegate real-environment and subjective validation to the user, and use screenshots only for targeted visual evidence.
- **Alternatives:** The previous uniform heavyweight process for every task was rejected.
- **Consequences:** Routine tasks load less context while product behavior, approval requirements, security boundaries, and risk-appropriate verification remain unchanged.

## SOL-010 — Integrated EE2 fork and distribution

- **Date:** 2026-11-27
- **Status:** accepted
- **Source:** user
- **Related spec:** docs/mvp-1.0.0/specs/done-005-ee2-fork-migration.md
- **Context:** The user already runs EE2 for price checking and other tools and does not want a second application and overlay. NDJSON export is unreliable and lacks timely character identity, while the standalone companion cannot fix its producer. EE2 supplies the desired overlay, settings, widgets, client-log pipeline, and adjacent gameplay utilities.
- **Decision:** Develop Acts Guide as a cohesive widget module in the editable `../Exiled-Exchange-2` fork. Reuse EE2's application, overlay, configuration, localization, client-log, and packaging infrastructure. Keep this repository for documentation and legacy migration sources. Release the result as a distinct fork edition with its own explicitly approved release/update configuration; do not depend on a separate EE2 runtime or NDJSON export. Supersede SOL-001, SOL-002, SOL-003, SOL-005, and SOL-007. Preserve SOL-004's content/state separation and SOL-008's per-character isolation; replace only its limited detection mechanism when verified evidence is implemented.
- **Alternatives:** A standalone raw-log application would duplicate infrastructure and add a second overlay. The standalone NDJSON companion cannot control producer defects or missing events. An external plugin is unavailable in EE2.
- **Consequences:** Familiar usage and shared infrastructure reduce migration work, but the fork must merge upstream EE2 changes deliberately and regression-test shared consumers. Guide changes remain isolated where possible. Public updates must not come from or overwrite through the upstream EE2 channel. The legacy prototype remains available until migration is approved; its shell, IPC, NDJSON integration, and packaging are not carried forward.

## SOL-011 — Prompt character identity from local chat

- **Date:** 2026-11-27
- **Status:** accepted
- **Source:** joint
- **Related spec:** docs/mvp-1.0.0/specs/done-006-prompt-character-identity.md
- **Context:** The user's real `Client.txt` proved that login, character selection, and zone generation contain no character name, while local chat contains the exact character name. Waiting for infrequent gameplay events left the checklist read-only for too long.
- **Decision:** After loading completes with unknown identity, send one visible local-chat message, `Exiled Exchange 2 initialized: <cryptographically random UUID>`, through the existing game-input path only while the game is active. Accept only a complete exact match of the outstanding token. Preserve unknown/read-only behavior, exact case-sensitive per-character isolation, existing identity events, and invalidation on return to character selection.
- **Alternatives:** Guessing identity from other events and adding manual character selection were rejected. Relogin and restart reliability changes remain deferred pending a concrete reproducible case.
- **Consequences:** Character identity is established promptly without process memory or internal game APIs. Users see one explanatory initialization message per identity lifecycle. The existing parser, export path, XP Tracker, and guide retain their responsibilities. Supersedes SOL-008's limited detection mechanism while retaining its isolation guarantees.

## SOL-012 — Deferred startup character identification

- **Date:** 2026-11-27
- **Status:** accepted
- **Source:** user
- **Related spec:** specs/mvp-1.0.0/specs/010-startup-character-identification.md
- **Context:** Specification 006 triggers only after loading completes. Starting EE2 inside a zone produces no such event, and a message skipped while the game is inactive leaves an outstanding token that prevents later attempts.
- **Decision:** Request identity automatically when client-log state initializes and after loading completes. Main coalesces one pending message while the game is inactive and sends it on activation. Reuse the outstanding UUID for later loading retries; cancel unsent delivery after other identity evidence or return to character selection. Do not add a manual button or character entry.
- **Alternatives:** Manual identification, manual character selection, old-log replay, and unconditional input while the game is inactive were rejected.
- **Consequences:** Mid-zone startup and inactive-focus startup recover automatically without weakening exact-match identity. Unanswered loading attempts may repeat the visible message while identity remains unknown, but known characters receive no further messages.

## SOL-013 - Acts Guide zone aliases derived from the route in Client.txt

- **Date:** 2026-12-02
- **Status:** accepted
- **Source:** joint
- **Related spec:** specs/mvp-1.0.0/specs/done-011-single-file-acts-content.md
- **Context:** Client.txt identifies areas only by internal IDs (for example G2_2) and area levels. It contains no display names, so the table locations cannot be matched directly to log IDs. The log from the start of the first campaign run (acts 1–2 shown in the first run) was used for the route order and levels.
- **Decision:** Aliases for acts 1–4 and for travel locations are derived by matching the table route to the first-run sequence of area IDs, then confirmed by the user where ambiguous. Confirmed in this round: G2_2 = Traitor's Passage and G2_3 = The Halani Gates. Other derived mappings are accepted as inferred until reconfirmed. Entries that cannot be placed remain explicit gaps and are not guessed.
- **Alternatives:** Using the end of the log was rejected because the later part of the session is past the acts. Aliases taken from the act-01 reference were kept only for act 1 zones they already cover.
- **Consequences:** The content converter can produce a checked file for acts 1–4. Any future correction to an inferred alias is a content change, not a parser change. The mapping must be re-verified against new logs when game updates change area IDs.
- **Confirmed:** 2026-12-03 by the user for acts 1–4: Ogham Village = G1_13_2, The Manor Ramparts = G1_14, Ogham Manor = G1_15; Lightless Passage = Abyss_Intro, The Well of Souls = Abyss_Hub; act 2–4 mappings as listed in convert-raw-tables.mjs.
- **Decided:** 2026-12-03: locations that have no table row (Trial of the Sekhemas, The Temple of Chaos, The Trial of Chaos, Plunder's Point) and non-act locations (Vaal Ruins, Shrine Hideout) are not mapped and not added to the content.
