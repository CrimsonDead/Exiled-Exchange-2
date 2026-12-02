# 008 — Local diagrams

- **Status:** draft
- **Created:** 2026-11-27
- **Approved:** pending
- **Completed:** pending
- **MVP stage:** 4

## 1. Goal and scope

Allow integrated guide visits to include ordered local PNG/JPEG/SVG diagrams with localized captions and enlarged viewing. Images are bundled EE2 assets, load without a companion service, and fail nonfatally.

## 2. Functional behavior

- A visit may show ordered diagrams with captions and an accessible enlargement action.
- Enlarged viewing has an accessible close action and works within EE2's existing overlay/focus model without introducing a remote window or unrestricted navigation.
- Missing, unsupported, or invalid images show a bounded visible error while text, checklist state, and other images remain usable.
- Guide content remains data-only: SVG is displayed as an image, not injected as executable markup; no scripts, remote URLs, or arbitrary filesystem paths are allowed.

### Non-goals

- No image editor, downloads, remote content, user import, video, PDF, external browser integration, or changes to native overlay behavior.

## 3. Acceptance and verification

- [ ] Ordered local PNG/JPEG/SVG references and localized captions validate and display in the integrated widget.
- [ ] Enlargement and closing are keyboard/pointer accessible and do not unexpectedly steal or trap game input.
- [ ] Missing images, invalid references, traversal, absolute/remote paths, and unsupported formats are rejected or shown nonfatally with relevant content context.
- [ ] SVG and other content cannot execute guide-provided script or navigate the renderer.
- [ ] Packaged assets work from a clean test location without source paths or a development server.
- [ ] Full fork checks and packaging pass; the user validates real overlay enlargement, focus, and visual usability.

## 4. Decisions and dependencies

- Depends on specification 005; independent of automatic completion except for shared content versioning.
- Reuses `SOL-004` and `SOL-010`; no new dependency is expected.
- Blocking content decision before approval: provide/select the initial diagram and confirm its license/source. No diagram is to be fabricated merely to satisfy the stage.
- Open questions: none beyond initial content selection.

## Completion report

Pending implementation, verification, and explicit user approval.
