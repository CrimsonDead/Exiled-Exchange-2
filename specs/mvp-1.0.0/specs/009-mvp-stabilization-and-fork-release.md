# 009 — MVP stabilization and fork release

- **Status:** draft
- **Created:** 2026-11-27
- **Approved:** pending
- **Completed:** pending
- **MVP stage:** 5

## 1. Goal and scope

Stabilize the integrated Acts Guide MVP, verify that the user's EE2 edition remains a complete working EE2 application, and prepare a reproducible packaged release with explicit installation, saved-data, update, rollback, and removal behavior.

This stage validates distribution design and produces a local release candidate. Publishing, pushing tags, changing remotes, enabling a production update feed, or replacing the user's installed EE2 still requires explicit approval at the moment of action.

## 2. Functional behavior

- The initial release contains the user-approved guide content and all approved MVP behavior.
- Users receive one EE2 edition with Acts Guide in the familiar widget/settings UI; no companion setup or NDJSON export is required.
- Installation and upgrades preserve compatible EE2 configuration and guide progress. A user can distinguish this edition from upstream and understand which update channel it uses.
- Upstream EE2 updates must not silently replace the fork, and fork updates must not be published into upstream. Update metadata, application identity, release repository, and versioning are verified rather than inferred from the current Git remote.
- Release notes identify included upstream EE2 baseline, guide changes, known limitations, and real-game validation status.
- Removal and rollback behavior is documented, including which configuration/progress is shared or retained. No real user data is deleted during verification.

### Non-goals

- No unrelated EE2 feature development, mandatory remote guide content, account service, automatic content updates, or migration of the legacy standalone progress without separate approval.
- No actual public publication without an explicit release command from the user.

## 3. Technical approach

- Complete content and resolve only approved blocking defects; record unrelated discoveries in `TODO.md`.
- Audit `main/package.json`, `main/electron-builder.yml`, updater implementation, CI/release documentation, application identity, config paths, and current `origin`/upstream setup. The existing generic GitHub publish configuration is not sufficient evidence of safe fork updates.
- Choose and document the fork's release repository, version scheme, artifact names, update metadata, signing status, installation/config compatibility, and rollback. Keep the existing EE2 data identity during migration unless a user-approved migration explicitly changes it.
- Merge/rebase upstream only as an explicitly approved release operation; never perform destructive Git shortcuts. Regression-test guide isolation and shared client-log consumers after synchronization.
- Run both packages' full checks and packaging. Test the actual artifact from a clean location with disposable configuration, not the user's live installation.
- Update the fork-local `specs/USER_GUIDE.md` to describe the implemented integrated product and archive the legacy standalone instructions clearly if still needed. Do not move these documents into EE2's existing `docs/`.

Work order: content/freeze audit; distribution identity and updater design; full automated and fixture regression; clean artifact installation/upgrade/rollback checks; real-game user validation; documentation/report and approval; only then separately publish if requested.

## 4. Acceptance and verification

- [ ] Every approved integrated specification's applicable acceptance criteria passes or is explicitly reported as unverified.
- [ ] Guide zone/character/checklist/rules/images and existing XP Tracker pass fixture and packaged-artifact checks.
- [ ] Price check, item check, map check, stash search, overlay visibility/focus, hotkeys, settings, and config migration receive appropriate regression smoke checks without expanding their scope.
- [ ] The release candidate works from a clean location without source checkouts, Node/npm, or development servers and preserves compatible config/progress across restart and upgrade.
- [ ] Artifact/repository/version/update configuration demonstrably isolates the fork from upstream update replacement. A controlled update test uses disposable releases/data and does not publish publicly without approval.
- [ ] Installation, update, rollback, removal, retained data, signing warnings, and upstream baseline are documented truthfully.
- [ ] Real-game zone changes, prompt character identity, checklist rules, diagrams, XP Tracker, and price-check scenarios are validated by the user or explicitly remain unverified.
- [ ] Both packages' typecheck, lint, format, tests/builds, and packaging pass. The user approves MVP completion before specification closure.

## 5. Decisions and dependencies

- Depends on completed specifications 005–008 and `SOL-010`.
- The current fork remote is `CrimsonDead/Exiled-Exchange-2`, while package metadata still references the original project; this mismatch must be deliberately resolved and tested before public updates.
- No signing certificate, publication token, or public release availability is assumed.
- Blocking decisions before approval: final distribution name/identity, release repository, versioning relative to upstream EE2, and whether automatic updates are included in MVP or only manual artifacts. These choices affect user behavior and cannot be silently inferred.

## Completion report

Pending implementation, verification, release decisions, and explicit user approval.
