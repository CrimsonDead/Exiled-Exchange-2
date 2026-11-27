# NNN — Short title

- **Status:** draft | ready | in-progress | blocked | done
- **Created:** YYYY-MM-DD
- **Approved:** YYYY-MM-DD or pending
- **Completed:** YYYY-MM-DD or pending

Describe only task-specific decisions. Reference `AGENTS.md`, nested instructions, and relevant `SOLUTIONS.md` entries instead of repeating global requirements.

## 1. Goal and scope

State the problem, desired outcome, included behavior, and task-specific non-goals.

## 2. Functional behavior

Describe observable behavior and important edge cases without implementation details. Omit sections that add no information beyond the goal.

## 3. Technical approach

List verified entities to reuse or modify and proposed new entities. Explain only task-specific data flow, compatibility, persistence, security, and relevant decisions. Include a short ordered work plan when it helps coordinate a non-trivial task.

## 4. Acceptance and verification

- [ ] List independently checkable outcomes.

For each outcome, specify the appropriate automated test or manual scenario only when the criterion does not already make it obvious. Give manual preconditions, actions, and expected results where needed. Identify checks requiring real EE2 or the game. Include focused and final toolchain checks according to `AGENTS.md`.

## 5. Decisions and dependencies

Record agreed decisions, assumptions, blocking dependencies, relevant journal entries, out-of-scope discoveries, and open questions. Write `None` where applicable. Resolve questions affecting behavior or scope before approval.

## Completion report

After verification, summarize implementation, results, unverified criteria, and user approval. Link new solution, issue, and TODO entries.
