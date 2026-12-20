# AI Workflow Rules

## Approach
Build PranRekha end to end against these context files and the master research report. The user asked for the complete product, not phases. Work through the units in the build order in `progress-tracker.md`, and verify each unit before moving on.

## Scoping Rules
- Work on one feature unit at a time.
- Prefer small, verifiable increments.
- Do not combine unrelated system boundaries in a single step.

## When to Split Work
Split a step if it combines any of:
- UI and backend coordinator changes.
- Voice pipeline and web UI changes.
- Behaviour not defined in the context files.

## Handling Missing Requirements
- Do not invent product behaviour beyond the context files and the research report.
- Record open questions in `progress-tracker.md`.

## Protected Files
- `apps/web/components/ui/*` (shadcn-generated): edit only through the shadcn CLI or for token changes.
- `research_notes/`, `reports/`: research record, do not edit.

## Keeping Docs in Sync
Update the context files whenever the architecture, storage, standards or scope change.

## Before Moving to the Next Unit
1. The unit works end to end and its tests pass.
2. No invariant in `architecture.md` is violated.
3. `progress-tracker.md` is updated.
4. Typecheck and build pass for the touched workspace.
