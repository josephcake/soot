# @soot/planner

> **Status: partial (Milestone 1 scope implemented, plus a model-backed decomposer).** The
> default decomposer is a deterministic fixture lookup. `ModelDecomposer` (ADR-033) is verified
> with mock model clients and used by the CLI when a `decomposer` model is configured (ADR-034);
> it has decomposed live prompts with `deepseek/deepseek-flash` (2026-11-13, ADR-039).

## Prompt intake

`createPromptIntake({ prompt, context, intendedOutcome })` returns a deep-frozen `PromptIntake`:

- `originalPrompt` is the exact input (string or UTF-8 bytes), never trimmed or normalized, and
  `promptSha256` identifies it byte-for-byte. Invalid UTF-8 and lone surrogates are rejected
  because they cannot round-trip.
- `context` is validated against `ProjectContextSchema` (name, relevant files, issue/doc
  references, notes). Unknown fields are rejected. The CLI fills this with a bounded
  repository sketch (ADR-056) and the model-backed decomposer fences it as untrusted data.
- `intendedOutcome` is the caller's statement (`source: 'user'`) or, if none is given, the
  prompt itself (`source: 'prompt'`). No interpretation happens in Milestone 1.

## Decomposition

`Decomposer` is the interface every decomposer satisfies. `FixtureDecomposer` matches a prompt (case/whitespace-insensitive) against recorded
fixtures and returns validated tasks plus their dependency graph, or throws `NoFixtureError`.
It does not analyze language.

`SPEC_FIXTURES` records expected decompositions for the build spec's §3 example and §17 Tests
1, 2, and 4. Token estimates in fixtures are placeholders, not measurements; costs are `null`
until model routing (Milestone 3).

## Model-backed decomposition (mocks only)

`ModelDecomposer({ model })` asks a caller-supplied `ModelClient` (from
`@soot/provider-adapters`) for structured output shaped like the task contract, then validates
the answer exactly like a fixture: every task through `parseTask` (ids, non-empty criteria,
project-relative paths, no self-dependency), the set through `buildTaskGraph` (unique ids, known
dependencies, no cycles, file conflicts serialized), plus `estimate.costUsd` must be `null` and
the task count must stay under `maxTasks` (default 20). Any failure is a
`ModelDecompositionError` with a `reason` (`model-call-failed`, `invalid-output`,
`invalid-graph`) and the issues found; no partial graph is returned and the prompt text is not
copied into the error.

`createDecomposer({ fixtures, model })` picks the implementation:

- no `model` (or `null`): a plain `FixtureDecomposer`. No model client is created and nothing
  touches the network; unknown prompts throw `NoFixtureError`.
- a `model`: `FixtureThenModelDecomposer`. Recorded prompts still come from fixtures without a
  model call; only prompts with no fixture go to the model.

The planner never creates a client or reads keys itself (ADR-022); the caller must pass one.
Tests use `createMockModelClient` and a `fetch` spy that fails on any call.

## Written complexity levels (optional, ADR-059)

`gradeTaskComplexity(model, tasks, options)` asks a model one "how hard" question per task,
with a one-line description of low, medium and high, and returns the tasks with `complexity`
replaced by the grade, plus the planner's label and the answers for each task. It reads only a
task's title and instructions, never throws for a failed call (a task with no usable answer
keeps the planner's label), and is used by the CLI only when `complexityGrading` is set in
`soot.config.json`. Verified with mock model clients and one live run; not shown to pick the
right model tier.
