# EE2 Acts Guide — Integrated User Guide

Acts Guide is an overlay widget in the maintained Exiled Exchange 2 fork. It uses EE2's existing Client Log reading and does not require a companion application, NDJSON export, or the Library alpha.

## Open and position the guide

Enable Client Log reading in EE2's Leveling settings and configure the game's `Client.txt` path. Open **Guide** from the EE2 widget menu. The single widget can be shown, hidden, and positioned like other EE2 widgets. Existing users receive it through configuration migration; it cannot be deleted.

The settings window's **Acts Guide** entry shows the detected zone. Character details and the all-character recovery action appear only in extended mode. Save/Cancel in EE2 settings does not control checklist progress: checklist changes save immediately.

## Navigate Act 1

The bundled guide contains nine ordered visits and thirteen guidance items. By default every item is plain guidance. In extended mode, two items have checkboxes and evidence-based automatic completion. Use the numbered buttons to browse visits, including repeated visits to the same zone. Guide text uses the EE2 language when available and falls back to English per field.

Until a new zone event arrives, the current zone is unknown and the first visit is selected. Entering a known zone automatically selects its first matching visit, including towns and repeated entries. Manual selection never changes the detected zone; the next zone event resumes automatic selection. A zone without a matching guide is identified explicitly while manual browsing remains available.

Invalid or unavailable bundled content produces a visible error without preventing the rest of EE2 from running.

## Customize the guide

The guide is one file with all acts, `guide.json` (schema 3). By default it is `apt-data/acts-guide/guide.json` under EE2's application data directory and is created as an empty template if missing. To use another file, set its absolute path in the Acts Guide settings (**Content file**); leave it empty for the default. **Open folder** opens the folder of the active file. The file is reread when the path changes. A malformed or invalid file shows a warning and the bundled test guide is used instead. The converted acts 1–4 content is `specs/mvp-1.0.0/content/guide.json`; copy it to the content location to use it.

Keep an item's `id` unchanged when editing its text to preserve progress. New items need unique IDs. Unknown saved IDs are retained if an item is temporarily removed. Guide schema version 2 supports an optional `autoComplete` object; items without it have no checkbox. These rules and their checkboxes are active only in extended mode. Only these declarative rules are supported:

```json
"autoComplete": {
  "event": "permanent-bonus",
  "zone": "g1_2",
  "permanentBonus": "+10% to [Resistances|Cold Resistance]."
}
```

`zone` is optional for `permanent-bonus`. Character matching always uses the active character. Arrival rules require a zone and use `{"event":"load-zone","zone":"g1_6"}`. Zone IDs and aliases are case-insensitive. Scripts, arbitrary expressions, and custom parser events are not supported. An invalid rule shows its item/path in a warning and removes only that item's checkbox; its text remains readable.

## Enable extended mode

Character identification, checklists, saved per-character progress, resets, and automatic completion are disabled by default. To enable all of them, close EE2 and edit `apt-data/config.json` under EE2's application data directory. Add or change this top-level property, then start EE2 again:

```json
"actsGuideExtended": true
```

There is deliberately no toggle in the widget or settings interface. Set the property to `false` to return to zone-based guidance without deleting saved progress. Existing configurations migrate with extended mode disabled.

## Complete and reset checklist items

The behavior in this section applies only when extended mode is enabled. When Client Log reading is enabled and the active character is unknown, EE2 automatically requests identity at startup and after a zone finishes loading. This also works when EE2 starts in the middle of a zone. EE2 sends one visible local-chat message: `Exiled Exchange 2 initialized: <unique code>`. If the game is inactive, one message remains pending until the game becomes active. The character name on that exact response identifies the active character. An unanswered loading attempt may retry the same code; identified characters receive no further messages. Returning to character selection permits a new code for the next character. Newly parsed level-up, permanent-bonus, and player-death events also identify the character and cancel an unsent request.

Until identification, all guide content remains readable but checkboxes are disabled and no previous character's marks are shown.

Once identified, matching evidence completes automatic items. Beira's exact cold-resistance bonus in Clearfell and arrival in The Grim Tangle are the two bundled rules. Automatic marks are labelled in the interface. Selecting a checkbox manually also saves it. Clearing one stores a manual override, so duplicate or replayed evidence cannot restore it until reset. Progress survives application restarts and is independent between exact case-sensitive character names. The interface reports saving and storage failures; a failed write is not shown as success.

- **Reset guide** asks for confirmation and clears Act 1 only for the active character.
- **Reset character** asks for confirmation and clears all guide progress only for the active character.
- **Reset all saved progress**, in Acts Guide settings, warns and asks for confirmation before clearing progress for **all characters**. This is also the recovery action for damaged saved data.

Damaged or unreadable progress blocks normal checklist mutation without replacing the damaged file. Bundled guide content remains readable. Integrated progress is stored separately from EE2 widget configuration in `apt-data/acts-guide.json` under EE2's application data directory. Standalone prototype progress is not migrated.

## Development verification

Run the fork's renderer and main development commands in separate terminals after generating asset indexes. Production verification and packaging use the commands documented in the fork-local `specs/AGENTS.md`. For packaged checks, use a clean executable location, disable updates, and pass an explicit disposable `--user-data-dir` so the installed EE2 configuration is not changed; do not rely on `APPDATA` alone.

Real-game zone changes, character identification, overlay usability, restart persistence, and XP/price-check smoke scenarios require explicit user validation.
