# AGENTS.md

This repository is a fork of Exiled Exchange 2 (EE2) that hosts the EE2 Acts Guide, a guide widget inside the EE2 overlay. The fork remains a complete EE2 application. Read this file first; use nested `AGENTS.md` files and the journals in `specs/` for detail.

## Inherited from EE2

- Layout: `main/` (Electron main process), `renderer/` (Vue 3 overlay UI), `ipc/`, `dataParser/`, `docs/` (upstream user documentation; do not change it for Acts Guide work), `.github/workflows/`.
- Conventions from `DEVELOPING.md`: strict TypeScript, Vue 3 single-file components, ESLint, Prettier, pre-commit hooks (`.pre-commit-config.yaml`), Vitest in the renderer.
- Keep Acts Guide code cohesive so that upstream EE2 changes merge with minimal conflicts.

## Project boundaries

- Acts Guide code lives in EE2's existing packages: `renderer/src/web/acts-guide/`, `main/src/host-files/ActsGuide*.ts`, `renderer/public/data/acts-guide/`, and configuration in `renderer/src/web/Config.ts`.
- Do not add a second application shell, a companion window or transport, an NDJSON dependency, or a standalone user-data migration.
- Shared client-log changes are exceptional and additive, and must be regression-tested against XP Tracker and NDJSON export.
- The renderer reaches files only through narrow typed IPC. No generic filesystem access. Guide content is data only: no executable script and no remote URLs.
- Extended behavior (character identity, checklist persistence, automatic completion) is gated by the shared configuration flag `actsGuideExtended`. It is disabled by default and has no UI control.
- Do not publish a release or enable an update feed without explicit user approval. The fork's update channel must stay isolated from upstream EE2.
- Do not make unrelated EE2 changes or opportunistic refactors.

## Specifications and journals

- Product documentation, roadmap, and specifications live in `specs/`. Rules for that tree are in `specs/AGENTS.md`.
- The roadmap is `specs/mvp-1.0.0/MVP.md`. Task specifications are in `specs/mvp-1.0.0/specs/`, using `specs/SPEC_TEMPLATE.md`.
- Implementation of a stage requires its approved specification. Lifecycle: draft, user approval, implementation and verification, user approval of completion, then rename to `done-NNN-…`.
- Journals: `specs/SOLUTIONS.md` (SOL-NNN, durable decisions), `specs/ISSUES.md` (ISS-NNN, resolved non-obvious problems), `specs/TODO.md` (TODO-NNN, deferred work). A TODO entry does not authorize work.
- Specifications 001–004 are historical. Do not rewrite them as if they were implemented in the fork.

## Verified commands

Taken from EE2 CI (`.github/workflows/`) and `package.json`. Run each command from the package directory. Use Node 24.

- Renderer: `npm ci`. Index files are generated automatically by a Vite plugin (`renderer/src/assets/vite-plugin-make-indexes.ts`) during tests and builds. Checks: `npm run check-types`, `npm run lint`, `npm run test`, `npm run build`. Formatting: `npm run format` rewrites files, so confirm the result with `git status`.
- Main: `npm ci`. Checks: `npm run check-types`, `npm run lint`, `npm run build`. Local packaging: `npm run package`. Signing requires a certificate. The main package has no test runner yet (TODO-004).

## Verification

- Run focused checks for the package you changed, then the full renderer and main checks before reporting completion.
- Automated fixture tests belong in `renderer/specs/`.
- Real-game behavior, overlay focus, and visual checks are validated by the user. Report them as unverified until performed.
- A packaged artifact must work from a clean location without Node, npm, source checkouts, or a development server.

## Language

- Specifications, journals, and code comments are in English. The user communicates in Russian.
- Preserve relative links when copying or moving documents.
