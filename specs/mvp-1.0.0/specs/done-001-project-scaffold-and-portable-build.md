# 001 — Project scaffold and portable build

- **Status:** done
- **Created:** 2026-08-02
- **Approved:** 2026-08-02
- **Completed:** 2026-11-26
- **MVP stage:** 1

## 1. Summary

Create the minimal executable foundation for EE2 Acts Guide. The result is a compact dark desktop shell with secure Electron process boundaries, reproducible development checks, and a Windows portable build that works after being copied outside the repository.

This stage establishes and verifies the toolchain. It does not implement guide or EE2 behavior.

## 2. Functional description and scope

The user can:

- launch the application as a regular compact desktop window;
- see the product name and a clear placeholder stating that guide functionality will be added later;
- close and relaunch the application normally;
- run only one application instance at a time; a second launch focuses the existing window;
- copy the Windows portable executable to another directory and run it without a development server or repository files.

The development workflow provides reproducible dependency installation, separate renderer/Electron development commands, type checking, linting, formatting checks, tests, production build, and Windows portable packaging.

### Functional non-goals

- No guide JSON, checklist, persistence, NDJSON reading, EE2 connection, or images.
- No always-on-top, frameless/transparent overlay, global shortcut, click-through, autostart, or saved window geometry.
- No auto-updater, installer, application account, remote content, or custom icon/design system.
- No macOS or Linux packaging in this stage.

## 3. Technical description and scope

### Existing entities to reuse

There is no application implementation or package manifest to reuse.

Reuse the requirements and decisions in:

- `AGENTS.md`;
- `SOLUTIONS.md` entries `SOL-001`, `SOL-002`, and `SOL-005`;
- `docs/mvp-1.0.0/MVP.md` stage 1.

The sibling EE2 repository remains read-only and is not required by the application or build.

### Existing entities to modify

- `AGENTS.md`: add only verified install, development, typecheck, lint, format, test, build, and packaging commands after their scripts exist.
- `docs/mvp-1.0.0/MVP.md`: keep the stage 1 specification link and status current.

### New entities to create

Exact filenames may be adjusted during implementation when a toolchain convention requires it, without changing the approved behavior or process boundaries.

- `package.json` and `package-lock.json`: pinned dependency graph and npm scripts.
- TypeScript, Vite, Tailwind/PostCSS, ESLint, Prettier, Vitest, and electron-builder configuration.
- `.gitignore`: generated dependencies, build output, release artifacts, logs, and local-only files.
- `src/main/`: application lifecycle, single-instance behavior, BrowserWindow creation, and initial typed IPC handler.
- `src/preload/`: bundled preload exposing only the initial application-information operation.
- `src/renderer/`: Vue entry point, root component, static shell, and Tailwind entry styles.
- `src/shared/`: the application-information result and its narrow IPC contract.
- `index.html` and minimal build scripts/configuration required to connect development and production processes.
- `tests/`: focused tests for pure configuration or logic introduced by this stage.

### Architectural approach

- Use one npm package with Electron 40.x, Node 24 for development, strict TypeScript, Vue 3, Vite 5, Tailwind CSS 3, esbuild, electron-builder, and Vitest.
- Pin direct dependency versions in `package.json`; commit the generated lockfile. Do not add React, a state store, a router, a UI component library, a schema library, a file watcher, or an IPC framework.
- Build main and sandbox-compatible preload as CommonJS bundles with Electron external. Build renderer with Vite.
- In development, load the local Vite URL. In production, load the bundled local renderer HTML. Do not load remote application content.
- Expose one typed `getAppInfo` operation through `contextBridge`; it returns the application name and version. Do not expose filesystem access, Electron objects, generic IPC send/invoke methods, or arbitrary channels.
- Use `contextIsolation: true`, `sandbox: true`, and `nodeIntegration: false`. Deny unexpected window creation. No `webviewTag` or additional external-link handler is needed until links exist.
- Keep the initial shell static. Application information flows only from main through preload to renderer.
- Generate main, preload, and renderer output beneath `dist/`; place electron-builder output beneath `dist/release/`. Do not commit generated output.
- Package a Windows x64 portable executable. No installer or automatic update integration.
- Use separate documented npm commands for the Vite development server and Electron main rather than adding a process-orchestration dependency.

## 4. Work plan

1. Create the npm manifest and install the selected build/runtime dependencies at compatible versions.
2. Add strict TypeScript, formatting, linting, and test configuration.
3. Implement the shared application-information contract, main lifecycle, secure window, preload bridge, and static Vue shell.
4. Add esbuild and Vite development/production wiring and electron-builder portable packaging.
5. Add focused tests for introduced pure logic, including the secure BrowserWindow options.
6. Run install-from-lockfile, typecheck, lint, format check, tests, and production build; fix stage-related failures.
7. Run the development application and verify the initial IPC flow and single-instance behavior.
8. Build the portable executable, copy it to a fresh directory outside the repository, stop development servers, and launch the copied artifact.
9. Update `AGENTS.md` with verified commands, review the diff with `ponytail-review`, and complete the specification report.

## 5. Acceptance criteria

- [x] A clean `npm ci` installs the committed dependency graph on Node 24.
- [x] Documented development commands start renderer and Electron, and the window displays the product name and placeholder.
- [x] Main, preload, and renderer follow the approved process boundaries; renderer has no direct Node/Electron/filesystem access.
- [x] `getAppInfo` is the only exposed application API and returns the expected name and version through typed IPC.
- [x] BrowserWindow uses context isolation, sandboxing, disabled Node integration, local-only content, and denied unexpected window creation.
- [x] A second launch focuses the existing window instead of creating another instance.
- [x] Typecheck, ESLint, Prettier check, and Vitest complete successfully using documented commands.
- [x] The production build completes without a development server or EE2 source dependency.
- [x] electron-builder produces a Windows x64 portable executable.
- [x] The executable copied to a fresh directory launches and displays the same shell without repository files or a development server.
- [x] Closing the copied application and deleting its copied directory removes this stage's installed artifact; no EE2 files are changed.
- [x] Generated dependencies and artifacts are ignored rather than committed.
- [x] `AGENTS.md` contains only commands actually created and verified.

## 6. Automated tests

- **Vitest:** secure BrowserWindow options enable context isolation and sandboxing, disable Node integration, and do not enable `webviewTag`.
- **Vitest:** any additional non-trivial pure helper introduced during implementation receives one focused regression test; no tests are added solely to pad coverage.
- **Toolchain checks:** strict TypeScript checking covers main, preload, renderer, shared contracts, and tests; ESLint and Prettier cover source and configuration files.
- **Build checks:** production renderer/main/preload builds and electron-builder packaging complete successfully.
- **Artifact smoke check:** launch the built portable executable outside the repository and verify the shell through observable window behavior. Record whether this was automated or manually validated.

No real game, EE2 runtime, personal logs, or private configuration are needed.

## 7. Manual user-validation scenarios

### Scenario 1 — Development shell

- **Preconditions:** Node 24 is installed and `npm ci` has completed.
- **Actions:** Start the documented development commands and open the application.
- **Expected:** One compact dark window displays `EE2 Acts Guide` and the guide-placeholder message. No remote page or developer setup is displayed as application content.

### Scenario 2 — Single instance

- **Preconditions:** The application is running.
- **Actions:** Launch it again using the same documented command or executable.
- **Expected:** The existing window is restored/focused and no second application window appears.

### Scenario 3 — Copied portable artifact

- **Preconditions:** Production packaging has completed and all development servers are stopped.
- **Actions:** Copy only the generated portable executable to a fresh directory outside the repository and launch it.
- **Expected:** The same shell opens without npm, Vite, EE2 sources, or machine-specific repository paths.

### Scenario 4 — Removal

- **Preconditions:** The copied portable application is closed.
- **Actions:** Delete the directory containing the copied executable and inspect EE2's directories without modifying them.
- **Expected:** The copied artifact is removed and no companion files were written into EE2.

Real-game and EE2 integration validation are not applicable to this stage.

## 8. Dependencies and assumptions

- Development uses the available Node 24 and npm toolchain; Node `v24.11.0` and npm `11.6.1` were observed in the current environment.
- Dependency downloads and electron-builder packaging require network access when packages or Electron binaries are not cached.
- Windows x64 is the packaging target. Code-signing, certificate setup, and SmartScreen reputation are outside this stage.
- The application name is `EE2 Acts Guide`; initial shell text is English.
- The default Electron icon is acceptable for this scaffold.
- Exact dependency versions and final commands do not exist yet and must be recorded only after creation and verification.

## 9. Open questions

None.

## 10. Out-of-scope discoveries

None at specification time. Record later discoveries in `TODO.md` and link them here.

## 11. Completion report

Implemented the pinned Electron 40 / Vue 3 scaffold, secure single-instance window, typed `getAppInfo` preload bridge, static dark shell, strict checks, and Windows x64 portable packaging. Verified clean `npm ci`, typecheck, ESLint, Prettier, Vitest, production build, development IPC through the displayed version, second-instance restoration/focus, portable packaging, copied-artifact launch without development servers, and deletion of the closed copied artifact. Portable smoke checks were automated through Windows window inspection and screenshots. The default Electron icon and unsigned-package warnings remain as approved. `npm audit` reports dependency advisories with no fix inside the required Electron 40 and Vite 5/Vitest 2 toolchain; direct Vue and PostCSS dependencies were updated to non-vulnerable patch releases. No real-game or EE2 validation is applicable. The user explicitly approved completion on 2026-11-26.
