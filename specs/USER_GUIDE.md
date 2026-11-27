# EE2 Acts Guide — Integrated User Guide

Acts Guide is an overlay widget in the maintained Exiled Exchange 2 fork. It uses EE2's existing Client Log reading and does not require a companion application, NDJSON export, or the Library alpha.

## Open and position the guide

Enable Client Log reading in EE2's Leveling settings and configure the game's `Client.txt` path. Open **Guide** from the EE2 widget menu. The single widget can be shown, hidden, and positioned like other EE2 widgets. Existing users receive it through configuration migration; it cannot be deleted.

The settings window's **Acts Guide** entry shows the detected zone and character and contains the all-character recovery action. Save/Cancel in EE2 settings does not control checklist progress: checklist changes save immediately.

## Navigate Act 1

The bundled guide contains nine ordered visits and thirteen checklist items. Use the numbered buttons to browse visits, including repeated visits to the same zone. Guide text uses the EE2 language when available and falls back to English per field.

Until a new zone event arrives, the current zone is unknown and the first visit is selected. Entering a known zone automatically selects its first matching visit, including towns and repeated entries. Manual selection never changes the detected zone; the next zone event resumes automatic selection. A zone without a matching guide is identified explicitly while manual browsing remains available.

Invalid or unavailable bundled content produces a visible error without preventing the rest of EE2 from running.

## Complete and reset checklist items

When the active character is unknown after a zone finishes loading, EE2 sends one visible local-chat message: `Exiled Exchange 2 initialized: <unique code>`. The character name on that exact response identifies the active character. The message is not repeated between zones; returning to character selection permits one new message for the next character. Newly parsed level-up, permanent-bonus, and player-death events also identify the character.

Until identification, all guide content remains readable but checkboxes are disabled and no previous character's marks are shown.

Once identified, select or clear a checkbox to save that character's progress automatically. Progress survives application restarts and is independent between exact case-sensitive character names. The interface reports saving and storage failures; a failed write is not shown as success.

- **Reset guide** asks for confirmation and clears Act 1 only for the active character.
- **Reset character** asks for confirmation and clears all guide progress only for the active character.
- **Reset all saved progress**, in Acts Guide settings, warns and asks for confirmation before clearing progress for **all characters**. This is also the recovery action for damaged saved data.

Damaged or unreadable progress blocks normal checklist mutation without replacing the damaged file. Bundled guide content remains readable. Integrated progress is stored separately from EE2 widget configuration in `apt-data/acts-guide.json` under EE2's application data directory. Standalone prototype progress is not migrated.

## Development verification

Run the fork's renderer and main development commands in separate terminals after generating asset indexes. Production verification and packaging use the commands documented in the fork-local `specs/AGENTS.md`. For packaged checks, use a clean executable location, disable updates, and pass an explicit disposable `--user-data-dir` so the installed EE2 configuration is not changed; do not rely on `APPDATA` alone.

Real-game zone changes, character identification, overlay usability, restart persistence, and XP/price-check smoke scenarios require explicit user validation.
