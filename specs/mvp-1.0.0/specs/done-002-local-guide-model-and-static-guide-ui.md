# 002 — Local guide model and static guide UI

- **Status:** done
- **Created:** 2026-11-26
- **Approved:** 2026-11-26
- **Completed:** 2026-11-26
- **MVP stage:** 2

## 1. Summary

Replace the scaffold placeholder with a local, data-driven Act 1 guide. The application will load and validate bundled JSON in the main process and display its zones, ordered checklist items, and supplementary notes in a compact Vue interface without requiring EE2.

The initial content comes from `TableExample.md`. The example contains Russian text; English is the required fallback language. Guide text and translations must be editable without TypeScript changes.

## 2. Functional description and scope

The user can:

- open the application and see the bundled Act 1 guide without configuring or running EE2;
- see the act title and select any zone visit represented in the guide;
- see the selected zone title while its content scrolls;
- read ordered checklist items and optional supplementary notes for that zone;
- see distinct loading, no-guide, invalid-settings, and invalid-guide states instead of a blank window or application crash;
- continue to see the application name and version.

The initial guide represents all 9 zone visits in `TableExample.md`, including repeated visits to Clearfell Encampment and The Grelwood as separate ordered entries. It preserves the Russian instructions and notes, adds English translations, and retains the `https://poe2.re/vendor` address as plain text. No external-link opening is added.

The guide JSON stores stable IDs and localized text together. A bundled JSON setting selects the preferred locale. If a required text is unavailable in that locale, its English text is displayed. English text is mandatory for every localizable field so fallback always works.

Checklist items are read-only in this stage. They have no interactive checkbox, temporary completion, or persisted progress.

### Functional non-goals

- No NDJSON reading, EE2 connection status, automatic zone selection, or current-game-zone detection.
- No manual or automatic completion, mutable checklist state, character/session identity, or reset.
- No diagrams, image references, enlarged views, or external-link handler.
- No user-facing settings screen, language switcher, guide import/export, remote content, or additional guides.
- No overlay, hotkeys, click-through, autostart, or window-geometry persistence.

## 3. Technical description and scope

### Existing entities to reuse

- `src/main/main.ts`: Electron initialization, narrow `ipcMain` registration, and local application window.
- `src/preload/preload.ts`: the existing `contextBridge` API and typed IPC invocation pattern.
- `src/shared/contracts.ts`: shared application contracts and `APP_NAME`.
- `src/renderer/App.vue`: the existing compact dark shell.
- `scripts/build-electron.mjs` and `package.json`: existing build and portable-packaging configuration.
- `TableExample.md`: source content to convert, then remove after the equivalent JSON is verified.
- `SOLUTIONS.md` entries `SOL-001`, `SOL-002`, `SOL-004`, and `SOL-005`.

### Existing entities to modify

- `src/main/main.ts`: load the guide through a focused main-process service and expose only its typed result through IPC.
- `src/preload/preload.ts`: add one guide-loading operation; do not expose paths, filesystem functions, Electron objects, or generic IPC.
- `src/shared/contracts.ts`: add validated guide DTOs, localized text types, and a discriminated loading result.
- `src/renderer/App.vue`: render guide navigation, selected-zone content, and loading/error/empty states using the preload API.
- `package.json`: include `config/` guide and settings files as packaged resources.
- `docs/USER_GUIDE.md`: describe static guide navigation, locale configuration, and removal of `TableExample.md` as a source file where relevant to users.
- `docs/mvp-1.0.0/MVP.md`: track this specification and its status.
- `AGENTS.md`: update only if a documented command or source-layout description actually changes.

### New entities to create

- `config/guides/act-01.json`: one versioned Act 1 guide containing ordered zone visits, stable zone and item IDs, aliases, localized titles/instructions/notes, and English fallback text.
- `config/settings.json`: bundled read-only settings containing the preferred locale, initially `ru`.
- `src/main/guideLoader.ts`: filesystem reading and runtime validation of settings and guide JSON, with bounded, actionable errors containing the relevant file path and entity ID where available.
- Focused Vitest coverage for validation, locale fallback, malformed data, missing files, and the source-content conversion.
- Any small presentation component or pure localization helper only if keeping it in the existing files would obscure their responsibility; no router, store, schema dependency, or component library.

### Architectural approach

- Use one guide document with `schemaVersion`, a stable guide ID, localized act title, and ordered zone-visit entries. A repeated game zone has a stable visit ID and references the same stable zone ID. Each zone has aliases and ordered items with stable IDs; optional notes use the same localization model.
- Keep all translations of a field in one object keyed by locale. Require nonempty English strings, validate the configured locale as a nonempty string, and fall back per field to English. Unknown compatible optional fields are ignored.
- Reject malformed JSON, unsupported schema versions, missing required fields, duplicate guide/visit/item IDs, empty ordered collections, and invalid value types. Report the content path and the most specific available guide, zone-visit, zone, or item ID. Do not terminate the application for content errors.
- Resolve only the fixed bundled settings and guide locations. This stage adds no renderer-selected or arbitrary filesystem path.
- In development, resolve content from the repository's `config/` directory. In production, resolve it from packaged resources. Do not depend on the current working directory or an EE2 checkout.
- Return either a validated guide DTO with the selected locale/fallback applied or a typed empty/error result. Keep parsing, validation, localization selection, and filesystem access outside Vue files.
- Preserve `contextIsolation: true`, `sandbox: true`, and `nodeIntegration: false`. Render all guide strings as text; do not interpret HTML or Markdown from JSON and do not execute guide content.
- Use simple Vue refs and native buttons for zone-visit selection. Keep the current act and selected zone heading visible while item content scrolls. Read-only items must not appear to be enabled checkboxes.
- Convert `TableExample.md` to JSON during this task and delete the temporary source table only after the conversion tests pass. Each numbered step becomes one ordered checklist item, `<br><br>` separates items, and Markdown emphasis markers are stripped to plain text during conversion; no markup is interpreted at runtime.
- Accept unknown non-empty locale codes and fall back to English per field when no matching translation exists.

## 4. Work plan

1. Add the guide and settings JSON, translating and structuring all rows from `TableExample.md` without changing their intended order.
2. Implement focused main-process loading, runtime validation, locale selection, and English fallback.
3. Extend the shared contracts and preload bridge with the single guide-loading operation.
4. Replace the placeholder with guide navigation, read-only content, sticky act/zone context, and explicit loading/empty/error states.
5. Package bundled content and add focused validation, fallback, error-path, and conversion tests.
6. Delete `TableExample.md` after verifying the JSON conversion and update the user guide and roadmap.
7. Run typecheck, ESLint, Prettier check, Vitest, production build, and portable packaging; inspect the actual development and copied portable behavior.
8. Review the changed code with `ponytail-review`, apply in-scope findings, and complete the verification report for user approval.

## 5. Acceptance criteria

- [x] Opening the application without EE2 displays the bundled Act 1 guide in Russian by default.
- [x] All 9 source rows appear in their original order, including distinct repeated visits to the same zones.
- [x] Every source instruction and supplementary note has Russian and English text; changing the bundled locale selects the available translation and falls back to English per field.
- [x] Guide text, ordering, notes, aliases, and translations can be changed in JSON without TypeScript changes.
- [x] Selecting a zone visit displays its ordered read-only items and notes; the act and selected zone remain visible while content scrolls.
- [x] Loading, no-guide, invalid-settings, and invalid-guide states are visible and do not crash the application.
- [x] Invalid data reports its file path and relevant entity ID when available; unsupported versions and duplicate IDs are rejected.
- [x] Unknown optional fields do not prevent loading, and guide content is rendered without HTML/Markdown execution.
- [x] The renderer receives guide data only through the narrow typed preload API and has no filesystem access.
- [x] The development application and copied portable executable load the same bundled content without repository paths or a development server.
- [x] `TableExample.md` is removed only after its content is represented and verified in JSON.
- [x] Typecheck, lint, format check, tests, production build, and portable packaging pass.

## 6. Automated tests

- **Vitest:** load the bundled guide and assert 9 ordered zone visits, stable unique IDs, repeated-zone identity, and preservation of each source row's instruction and note content against an independent expected dataset in the test, so the test remains valid after `TableExample.md` is deleted.
- **Vitest:** select Russian and English text and verify per-field English fallback for an incomplete non-English translation.
- **Vitest:** reject malformed JSON, unsupported schema versions, missing English text, invalid field types, empty required collections, and duplicate visit/item IDs with path and available entity context.
- **Vitest:** return typed missing-file errors for absent settings or guide data without throwing into the renderer.
- **Vitest:** ignore unknown optional fields and preserve item order.
- **Toolchain checks:** strict typecheck, ESLint, Prettier, production build, and electron-builder packaging.
- **Artifact checks:** verify packaged `config/settings.json` and `config/guides/act-01.json` and launch the copied executable without the repository or development server.

## 7. Manual user-validation scenarios

### Scenario 1 — Russian guide and navigation

- **Preconditions:** The development application is running with the bundled locale set to `ru`.
- **Actions:** Open the guide and select each zone visit, including both repeated Clearfell Encampment and The Grelwood visits.
- **Expected:** All 9 visits are ordered as in the source table; the correct Russian items and notes appear, the current act/zone remains visible while scrolling, and no item can be completed.

### Scenario 2 — English selection and fallback

- **Preconditions:** The bundled locale is changed to `en`; a separate temporary validation fixture has one missing non-English field.
- **Actions:** Reload the application for English, then exercise the fixture through its test or development harness.
- **Expected:** The application displays English text; a missing selected-locale field falls back to English without losing the rest of the guide.

### Scenario 3 — Invalid and missing content

- **Preconditions:** Disposable copies or test fixtures contain malformed guide JSON, invalid settings, and a missing guide file.
- **Actions:** Exercise each case through the real main-process loader and observable application state where practical.
- **Expected:** A specific visible error appears with relevant path/entity context; the window remains usable and no placeholder is mistaken for valid content.

### Scenario 4 — Copied portable artifact

- **Preconditions:** Packaging has completed and development servers are stopped.
- **Actions:** Copy only the portable executable to a fresh directory, launch it, navigate the guide, close it, and delete the copied directory after the process exits.
- **Expected:** The same guide works without Node, npm, EE2 sources, or repository content; no companion files are written into EE2.

No real-game or EE2 runtime validation is required for this static-guide stage. The user should review the translated guide content for gameplay meaning before completion approval.

## 8. Dependencies and assumptions

- Stage 1 remains approved and its Electron/Vue/IPC foundation is reused.
- `TableExample.md` is the authoritative source for initial Russian guide content and ordering.
- English is the mandatory base locale; Russian is the default selected locale.
- Repeated rows are separate visits within one act guide rather than duplicate guides.
- The external vendor-helper address is informational plain text in this stage.
- Content is bundled and read-only; changing the bundled locale is a development/configuration action, not a persisted user preference.
- No new runtime or development dependency is expected.

## 9. Open questions

None.

## 10. Out-of-scope discoveries

None at specification time. Record later discoveries in `TODO.md` and link them here.

## 11. Completion report

Implementation is complete and was explicitly approved by the user on 2026-11-26.

- Added the versioned bilingual Act 1 guide with 9 ordered visits and bundled Russian locale settings.
- Added main-process JSON loading, validation, localization, typed error results, and narrow preload IPC.
- Replaced the scaffold placeholder with static zone navigation, read-only steps, notes, sticky context, and explicit loading/empty/error states.
- Packaged both JSON files in `app.asar`, updated the user guide, and removed `TableExample.md` after independent conversion tests passed.
- Passed typecheck, ESLint, Prettier check, 8 Vitest tests, production build, and portable packaging on 2026-11-26.
- Verified the development UI and packaged application through their real renderer DOM: Russian content, 9 visit buttons, zone selection, items, and notes. Launched the portable executable copied to a separate directory and verified that the packaged resources contain both JSON files. Temporary verification files and processes were removed.
- `ponytail-review` found no unnecessary abstraction, dependency, or speculative flexibility to remove.
- Remaining user validation: review English translations for gameplay meaning and approve the completed stage. No real-game or EE2 validation is required for this stage.
