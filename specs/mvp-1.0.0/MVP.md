# EE2 Acts Guide — MVP 1.0.0

- **Status:** planned; architecture redirected to an EE2 fork
- **Target:** integrated widget in the user's Exiled Exchange 2 distribution
- **Specifications:** `docs/mvp-1.0.0/specs/`

## Goal

Deliver Acts Guide as a native EE2 overlay widget. Its default behavior uses EE2's parsed `Client.txt` state to display the matching local act/zone guide and local diagrams. It must expose unknown and invalid zone states instead of guessing.

Character identification, per-character checklist progress, manual checkboxes and resets, and evidence-based automatic completion are optional extended behavior. They share one boolean setting in EE2's configuration file, disabled by default. There is no checkbox or other control for this setting in the user interface. When the setting is disabled, the widget shows only zone-specific guidance and diagrams: no checklist, character identity UI, saved-progress UI, automatic-completion behavior, or automatic character-identification messages. Enabling the setting activates the already implemented extended behavior without requiring those features to be removed or reimplemented.

The user's fork remains a complete EE2 application. Price checking and other existing EE2 features remain available; the MVP must not regress them. The former standalone companion is a migration source, not the release target.

## MVP acceptance outcome

With the default configuration, a user opens the guide through the familiar EE2 widget menu and sees guidance and diagrams matching the current zone. The guide changes when a supported zone event arrives and remains readable without identifying a character, displaying a checklist, or saving progress. Zone detection uses sufficient in-process log events; no second application, companion window, EE2 NDJSON export, or Library alpha is required for the guide.

Extended-behavior acceptance applies only when the shared configuration setting is explicitly enabled: the existing character identification, per-character checklist, persistence/reset, and automatic-completion features become available according to their specifications. The setting is changed only in the configuration file and is not exposed in the widget or EE2 settings UI.

Release acceptance requires all applicable fork checks, a tested packaged artifact, preservation of shared log consumers and unrelated EE2 features, and explicit user validation of real-game scenarios. Public distribution additionally requires the fork's own release/update channel so upstream updates cannot replace or overwrite the fork.

## Development and distribution model

- Product documentation and migration sources remain in this repository. Implementation occurs in `../Exiled-Exchange-2` under the boundaries in `AGENTS.md`.
- Reuse EE2's overlay, widget registry, settings, configuration migrations, localization, client-log parser/state, persistence patterns, and packaging. Do not build a parallel application platform.
- Keep guide-specific code and data cohesive so routine upstream EE2 changes can be merged with minimal conflicts. Shared log changes are exceptional, additive where possible, and regression-tested against XP Tracker and NDJSON export.
- MVP releases are built from the fork and distributed as a distinct EE2 edition. Versioning, release notes, update metadata, installation/migration, and rollback belong to the fork, not the standalone companion.
- Do not publish or enable a production update feed without explicit user approval. A successful local package is not evidence that automatic updates are correctly isolated from upstream.

## Legacy prototype disposition

Completed specifications 001–004 describe the approved standalone prototype and remain as historical evidence and migration references. Their standalone runtime acceptance criteria are not criteria for the integrated release. Do not rename or rewrite them as if their implementation had occurred in the fork.

The configuration-gated behavior defined here supersedes unconditional character/checklist behavior in earlier specifications for the current product default. Those documents remain implementation and verification records; further work on the optional features is deferred, not deleted.

Reusable migration sources:

- `config/guides/act-01.json` and `config/settings.json`: initial bilingual content and content preferences;
- `src/main/guideLoader.ts`: validation, localization, and error behavior to adapt to EE2 asset loading;
- `src/main/zoneMatching.ts`: stable zone/alias matching;
- `src/main/checklistStore.ts`: validated character/guide progress, serialized writes, and reset semantics to adapt to the fork's persistence;
- `src/shared/contracts.ts`: guide and checklist domain shapes, excluding standalone integration/preload contracts;
- `src/renderer/App.vue`: navigation, checklist, error-state, and reset behavior to reimplement using EE2 widget/UI conventions;
- `tests/guideLoader.test.ts`, `tests/checklistStore.test.ts`, and zone/state tests: anonymized behavioral cases.

Do not migrate the standalone Electron lifecycle, BrowserWindow options, preload API, NDJSON watcher/discovery, manual NDJSON settings, portable packaging, or companion-specific IPC.

## Delivery stages

Each stage requires its own approved specification. This roadmap defines scope and order but does not authorize implementation.

### 1. Fork migration and integrated baseline

**Outcome:** The guide and automatic zone selection work inside EE2's overlay using in-process client-log state. The default configuration presents guidance without a checklist or character progress.

The existing manual per-character checklist and scoped resets remain implemented as extended behavior controlled by the shared configuration setting. The migration does not depend on NDJSON export and does not claim to fix prompt character detection by itself.

### 2. Prompt character identity

**Outcome:** When extended behavior is enabled, required missing events are added from demonstrated log evidence, and a character is identified promptly after a supported login/character-selection flow. With the default configuration, character identification and its automatic chat messages are inactive. Log reliability investigation is deferred until a concrete reproducible case is available.

This stage explicitly protects XP Tracker, existing events, and NDJSON export. If the game provides no sufficient character evidence, the specification must record the limitation and obtain a user decision rather than guess.

### 3. Evidence-based automatic checklist completion

**Outcome:** When extended behavior is enabled, selected items complete automatically only when validated rules and event payloads prove the configured condition. Manual and automatic completion remain distinguishable, reversible as specified, and safe under replay/duplicates. No automatic completion runs in the default configuration.

### 4. Local diagrams

**Outcome:** Guides display ordered bundled PNG/JPEG/SVG diagrams with captions, enlargement, safe paths, and nonfatal missing-image handling through EE2's asset mechanisms.

### 5. MVP stabilization and fork release validation

**Outcome:** Initial release content is complete; integrated guide behavior and existing EE2 consumers pass regression checks; the packaged fork is tested from a clean location. Installation, saved-data migration, release/update isolation, and removal are documented and verified before public distribution.

## Explicitly outside MVP 1.0.0

- A separate companion application, second overlay, or runtime dependency on another EE2 process.
- EE2 internal HTTP/WebSocket clients and raw-log parsing outside EE2's existing client-log pipeline.
- Guide import/export, executable guides, external plugins, or mandatory remote guide content.
- Gameplay automation, process injection, game-memory access, or game/EE2 modification beyond the maintained source fork.
- Unrelated EE2 redesign, opportunistic refactors, or trade/price-check feature work.
- Public release publishing or update-feed migration without explicit approval.

Deferred discoveries belong in `TODO.md`. Changes to this scope require explicit user agreement.

## Stage tracking

| Stage                                            | Specification                                                                                                          | Status      |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ----------- |
| Legacy 1. Standalone scaffold                    | [001 — Project scaffold and portable build](specs/done-001-project-scaffold-and-portable-build.md)                     | Legacy done |
| Legacy 2. Guide model and static UI              | [002 — Local guide model and static guide UI](specs/done-002-local-guide-model-and-static-guide-ui.md)                 | Legacy done |
| Legacy 3. NDJSON zone selection                  | [003 — NDJSON integration and current-zone selection](specs/done-003-ndjson-integration-and-current-zone-selection.md) | Legacy done |
| Legacy 4. Manual persistence/reset               | [004 — Manual checklist persistence and reset](specs/done-004-manual-checklist-persistence-and-reset.md)               | Legacy done |
| 1. Fork migration and integrated baseline        | [005 — EE2 fork migration](specs/done-005-ee2-fork-migration.md)                                                       | Done        |
| 2. Prompt character identity                     | [006 — Prompt character identity](specs/done-006-prompt-character-identity.md)                                           | Done; optional |
| 2.1 Startup character identification             | [010 — Startup character identification](specs/010-startup-character-identification.md)                                  | Deferred; optional |
| 3. Evidence-based automatic completion           | [007 — Evidence-based automatic completion](specs/007-evidence-based-automatic-completion.md)                          | Deferred; optional |
| 4. Local diagrams                                | [008 — Local diagrams](specs/008-local-diagrams.md)                                                                    | Draft       |
| 5. Stabilization and fork release validation     | [009 — MVP stabilization and fork release](specs/009-mvp-stabilization-and-fork-release.md)                            | Draft       |
| 1.1 Single-file multi-act content and visits     | [011 — Single-file multi-act content and visit sequencing](specs/done-011-single-file-acts-content.md)                     | Done        |

A stage is `Done` only after implementation, verification, explicit user approval, and specification renaming under the task lifecycle.
