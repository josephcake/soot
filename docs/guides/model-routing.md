# Model routing

Every task is routed on its own (ADR-023). The router calls no model: it uses the task's
declared profile, your registry, and soot's own record of past outcomes.

## Steps

1. **Evaluate the task.** Start from the planner's complexity (`low`, `medium`, `high`), or the
   graded one when [written complexity levels](#written-complexity-levels-optional-adr-059)
   are on, and only raise it: debugging, security and architecture work is at least medium; more than 50k
   planned tokens is at least medium, more than 150k is high. Security, architecture and data
   migrations are _high-risk_ and use the `high` threshold. Every rule that fires is recorded.
2. **Filter models.** Required capabilities (unknown counts as missing), context window, max
   output, availability, price, cost caps, and listed-only providers (never called).
3. **Estimate cost** from your registry's sourced prices, or soot's sourced price catalog for
   models you left unpriced (`EstimatedUsd`, never an actual; see
   [prices](configuration.md#prices)). A model with no price has an unknown estimate; run the
   [update-model-pricing prompt](../../skills/update-model-pricing/SKILL.md) to add one.
4. **Estimate reliability** for the task's tier: your prior blended with history,
   (prior·5 + successes) / (5 + attempts). Without a prior, history counts after 3 attempts.
5. **Pick by policy:**

| Policy   | Thresholds (low/medium/high) | Picks                                                  |
| -------- | ---------------------------- | ------------------------------------------------------ |
| Economy  | 0.60 / 0.70 / 0.80           | cheapest model above the threshold                     |
| Balanced | 0.75 / 0.85 / 0.90           | lowest estimated cost per success (cost ÷ reliability) |
| Quality  | 0.85 / 0.90 / 0.95           | most reliable model above the threshold                |

These are untuned defaults, not measurements. If nothing qualifies, the task is unroutable
with a reason (no silent fallback).

A model needs a reliability prior in your models file (`reliability: {low, medium, high,
source}`), enough recorded history, or a **tier**; soot ships no priors.

### Tiers (ADR-043)

A model's `tier` (`low`, `medium`, `high`) is the hardest work soot gives it while its
reliability for that work is unknown. Models soot adds from your keys get a tier from their
list output price (under $2.50/MTok `low`, from $15 `high`, `medium` between); you can set one
on any model in your models file.

- A tiered model with unknown reliability qualifies for tasks at or below its tier and is
  ranked by the policy objective (cheapest first under Economy and Balanced; highest tier
  first under Quality). Models with measured or configured reliability rank ahead of it
  under Balanced and Quality.
- If no model's tier reaches the task, soot uses the strongest tier available (and within it
  the higher list price) and says so in the reason. A custom policy can set
  `tierFallback: false` to make such tasks unroutable instead.
- Once soot has recorded enough outcomes for a model at a tier (3 without a prior), measured
  reliability and the policy threshold take over from the tier.

Example with only `XAI_API_KEY` and `DEEPSEEK_API_KEY` set, Balanced: a small CSS change goes
to `deepseek/deepseek-flash`, a medium React task to `xai/grok-4.3`, a hard debugging task to
`xai/grok-4.7` (no high-tier model, so the strongest available). A hosted model with no
`contextWindow` is assumed to take 32,000 tokens (`HOSTED_CONTEXT_FLOOR`), so ordinary tasks
can route to it; local endpoints and larger tasks need the window configured (ADR-039).

Local runtimes (ADR-045): models soot finds on Ollama or LM Studio are free and tier `low`
with an assumed 4096-token window, so with Ollama running next to those two keys the CSS
change goes to the local model instead, and the medium and hard tasks route as above. A task
bigger than the local window skips the local model.

## Written complexity levels (optional, ADR-059)

The planner's prompt does not define low, medium and high, so the same kind of task can get a
different label from one plan to the next. With `"complexityGrading": {}` in
`soot.config.json`, soot asks the decomposer model one more question about each model-planned
task, and the answer replaces the planner's label before step 1:

> How hard is this task? Give the level a reviewer of the finished change would give it, judged
> by how much of the existing code the change touches. If the task lists several existing places
> that must all change together, prefer high.

| Level  | Description the model is given                                                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| low    | Adds something new that follows a pattern already in the code; or renames, moves or refactors with no change in behaviour; or changes existing behaviour in one place that the task names. |
| medium | Changes existing behaviour in one place, but the task does not say where or how: the agent has to find the place or decide where the change belongs.                                       |
| high   | Changes existing behaviour in several places that must all match.                                                                                                                          |

The model reads the task's title and instructions only. Each task is asked three times; more
than half the answers decide, a tie takes the higher level, and no majority means high. If the
grader gives no usable answer, the planner's label stays. `soot run` prints one line per task
(`soot: complexity: <task>: low; planner said medium; answers: low 3, medium 0, high 0`) and
the run report keeps both labels under `decomposition.complexityGrading`. Settings and cost are
in [configuration](configuration.md#written-complexity-levels-optional-adr-059).

This makes the label repeatable; it is **not shown to pick the right tier**. ADR-059 lists the
sources behind the wording, what was measured (a nine-task check and one live run), and what
was not: the medium level has no published test behind it, and no task has yet been graded
high in a real run.

## History comes from soot's verdicts

After each attempt soot records its **own** verdict with the model and tier in `soot.sqlite`:
`verified` (soot's checks passed on the task's real diff) or `failed` (checks failed, edits
outside the lease or to protected paths, no changes, or the agent failed). Agent claims never
count. `soot run` loads these outcomes before routing, so a model that keeps failing soot's
checks at a tier stops being chosen for that tier (`tests/m6-cli-end-to-end.test.ts`).

Each outcome also records the runner. Runs with `--agent api` or `--agent acp` use only
`api`/`acp` outcomes, so test-double (mock) results never lower a real model's reliability;
mock runs still read everything (ADR-039).

## During a run

The adaptive supervisor (ADR-024) retries, falls back to another provider, or escalates one
tier up when an attempt fails or soot's verification fails, passing the earlier findings on.
Attempts, escalations and budgets are bounded. Every decision is printed by `soot run`, kept
in the run's report and appended to its audit log (ADR-030).

## Inspect

```sh
soot models   # every model (yours and auto-added): eligible or why not, price, tier
soot status <run-id>   # the model path of each task and every decision
```

Savings are reported only from measured runs. The first benchmark
([docs/benchmarks/2026-11-14.md](../benchmarks/2026-11-14.md), M6-08) is small: two vendors, six
prompts, three repetitions. On the light and medium prompts that passed in both arms, routing
cost 85% less than sending every task to `xai/grok-4.7`; on the one high-complexity prompt
routing picked the same model as the baseline and saved nothing.
