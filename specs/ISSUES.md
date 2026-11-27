# Issues

This journal records resolved non-obvious problems and reusable diagnostic lessons. Consult it before investigating familiar failures. Do not log routine implementation mistakes or expected test iterations.

## Entry format

Append entries with sequential IDs and English text. Corrections to an old entry must preserve its history and explain the correction.

```text
## ISS-NNN — Short title
- Resolved: YYYY-MM-DD
- Related spec: path or none
- Symptoms: observable failure and relevant error context.
- Environment: applicable OS/runtime/tool versions; no private data.
- Cause: confirmed root cause, distinguishing hypotheses if any remain.
- Resolution: applied fix and why it works.
- Prevention: regression test or diagnostic step.
- Verification: checks that confirmed the fix.
```

## ISS-001 — Windows file notifications precede completed writes

- **Resolved:** 2026-11-26
- **Related spec:** docs/mvp-1.0.0/specs/done-003-ndjson-integration-and-current-zone-selection.md
- **Symptoms:** A recreated NDJSON file's existing event was occasionally emitted as new despite startup-at-EOF logic.
- **Environment:** Windows, Node 24, `fs.watch` plus polling.
- **Cause:** A notification can arrive after a file is created or truncated but before its writer finishes. A check can initialize at size zero and mistake the remaining initial write for an append.
- **Resolution:** After an established file lifecycle resets, stabilize through the next check and advance the offset without publishing its immediately appearing content. New appends are processed only afterward.
- **Prevention:** Keep the truncation/deletion/recreation regression test with actual filesystem notifications and polling.
- **Verification:** Vitest NDJSON lifecycle tests and real Electron fixture appends pass.

## ISS-002 — EE2 zone IDs are lowercase in real NDJSON

- **Resolved:** 2026-11-26
- **Related spec:** docs/mvp-1.0.0/specs/done-003-ndjson-integration-and-current-zone-selection.md
- **Symptoms:** Connected real EE2 events displayed `No guide matches g1_town` although `G1_town` was configured as an alias.
- **Environment:** Windows, installed EE2 and Path of Exile 2, real `client-log.ndjson`.
- **Cause:** Initial aliases copied the uppercase examples from the NDJSON format documentation, while actual EE2 output uses lowercase IDs. Exact matching is intentionally case-sensitive.
- **Resolution:** Replace the six EE2 aliases with their lowercase forms; retain case-sensitive matching and named title aliases.
- **Prevention:** Zone-matching tests use lowercase IDs and assert that uppercase IDs do not match. Validate future aliases against real exported events.
- **Verification:** Real events contained `g1_2` and `g1_town`; focused guide-matching tests pass.
