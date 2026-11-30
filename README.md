<p align="center">
  <img src="docs/brand/soot-lockup-4x.png" alt="soot" width="480" />
</p>

<h1 align="center">soot</h1>

<p align="center">
  Open-source, model-agnostic task-level orchestration for the AI coding tools you already use.
</p>

[![CI](https://github.com/josephcake/soot/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/josephcake/soot/actions/workflows/ci.yml)

_Named after the soot sprites, the black dust bunnies from Studio Ghibli. Formerly `intelligent-agent-router`._

> **Status: Milestones 1, 3, 4 and 5 done (mocks, fixtures and fixture git repos); Milestones 2
> (provider connectivity) and 6 (CLI and skill) in progress.**
> The `soot` CLI runs the whole workflow on a git repository from one prompt: decompose from
> recorded fixtures or an optional configured decomposer model, route each task under an
> Economy, Balanced or Quality policy, run independent tasks in parallel worktrees, verify each
> with the project's own checks, integrate serially and report per-task cost. Tasks run on real
> models with `--agent api` (live-tested with DeepSeek and xAI; Anthropic and OpenAI adapters are
> not yet run live), on a scripted mock, or through a configured ACP agent. An MCP server and a
> universal agent skill exist; **soot has run tasks through Claude Code once, for real** (one
> recorded run on macOS); Codex and other harnesses are not verified. See
> [`docs/project/PROJECT_STATUS.md`](docs/project/PROJECT_STATUS.md).

[![A real soot run in the dashboard: one prompt, three tasks on DeepSeek and Grok, all verified](docs/media/soot-real-run.gif)](docs/media/soot-real-run.mp4)

_A real run (soot a90063a, `soot dashboard --agent api --apply`): 3 of 3 tasks verified with
DeepSeek and Grok, $0.0092 counted (Grok's reasoning tokens weren't recorded then, so the true
cost is somewhat higher); Grok retried once after its first test failed soot's
check. The GIF shows only the real-time parts; click it for the full
[67-second video](docs/media/soot-real-run.mp4), where the wait is sped up and labeled._

## What this project is for

`soot` is planned as an open-source, model-agnostic **task-level
orchestration engine** that plugs into the AI coding tools developers already use
(as a skill, CLI, MCP server, or extension) instead of replacing them.

The intended flow, once built:

1. A developer sends **one prompt** to their existing coding assistant.
2. The engine decomposes it into a **task graph** with explicit dependencies and acceptance criteria.
3. Each task is routed **independently** to the cheapest model that can reliably do it.
4. Independent tasks run **in parallel**, isolated in git worktrees.
5. Tasks can be **escalated or downgraded** mid-flight without restarting unrelated work.
6. Results are integrated, validated with real evidence, and reported with **per-task cost**.

### How it differs from ordinary multi-agent systems

Model selection happens per task, not per prompt or per conversation, and it is revisited
during execution. The engine is a layer under existing harnesses, not another chat app or
coding assistant.

### Non-negotiables

- **Bring your own keys** — you pay providers directly; this project never resells model access.
- **Local-first** — orchestration state, credentials, and project context stay on your machine by default.
- **No vendor lock-in** — models/providers and IDEs/harnesses are replaceable independently.
- **Task-level billing** — every task's cost is tracked, including escalations.
- **Capability benchmarks** — routing learns from measured task outcomes, not marketing claims.
- **Safe concurrency** — git worktrees (or equivalent) isolate agents from each other.

These are recorded in [`docs/decisions/DECISIONS.md`](docs/decisions/DECISIONS.md).

## Current functionality (verified)

| Area                                  | Status                                                                 |
| ------------------------------------- | ---------------------------------------------------------------------- |
| pnpm monorepo, 15 packages            | Builds with `tsc -b` (project references)                              |
| Strict TypeScript                     | Typecheck passes                                                       |
| ESLint + Prettier                     | Lint and format check pass                                             |
| Vitest                                | Unit + repository-structure tests run                                  |
| `@soot/core`                          | Exports package metadata and `parseEnv()` for `SOOT_*` vars            |
| `@soot/task-graph`                    | Task + agent-result contracts (JSON Schema), dependency graph (M1)     |
| `@soot/planner`                       | Prompt intake; fixture decomposer; model decomposer (mocks, ADR-033)   |
| `@soot/agent-runtime`                 | Concurrent scheduler + `MockAgentRunner`; supervised attempts (M1, M4) |
| `@soot/context-manager`               | SQLite execution state and attempt history, resume after kill (M1, M4) |
| `@soot/observability`                 | Cost records and reports (M1, M5); routing log (M3); audit log (M5)    |
| `@soot/model-registry`                | User model config, availability, selection, sourced pricing (M2)       |
| `@soot/provider-adapters`             | `ModelClient` over the AI SDK, mocked-HTTP verified (M2)               |
| `@soot/model-router`                  | Per-task routing with policies and explanations, fixture-verified (M3) |
| `@soot/escalation`                    | Escalation, fallback, bounds, downgrade; mock-verified (M4)            |
| `@soot/integrations`                  | Worktrees, soot-run checks, merge-tree integration, reports (M5)       |
| `@soot/cli`, `@soot/harness-adapters` | `soot` CLI, MCP server, generic ACP driver (M6, partial)               |
| `@soot/dashboard`                     | Optional local dashboard, `soot dashboard`, 127.0.0.1 only (ADR-031)   |

### Supported providers

**Implemented.** Milestone 2 (in progress) adds adapters for Anthropic, OpenAI, Gemini
(`google`), OpenRouter (`openrouter`), and generic OpenAI-compatible endpoints (Ollama, LM
Studio) through the Vercel AI SDK in-process (ADR-017, ADR-019, ADR-022, ADR-049), tested
against mocked HTTP. With your own keys, `soot run --agent api` sends each task to its routed
model (ADR-039); this has been run live with DeepSeek (`deepseek-flash`, also as planner) and
xAI (`grok-4.7`) only. Anthropic, OpenAI, Gemini and OpenRouter have not been called live.
Set one or more of `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY` and
`DEEPSEEK_API_KEY` and soot adds those vendors' catalog models by itself, each with a tier
from its list price, and routes light tasks to cheap models and hard tasks to strong ones
(ADR-043, [auto models](docs/guides/configuration.md#auto-models-from-your-keys-adr-043)).
Gemini and OpenRouter are opt-in: setting `GEMINI_API_KEY` or `OPENROUTER_API_KEY` does
nothing until you declare a `google` or `openrouter` provider in your models file (ADR-049).
Keyless local runtimes (Ollama, LM Studio) on their default ports are found the same way and
take light work first at $0 (ADR-045,
[local models](docs/guides/configuration.md#keyless-local-models-adr-045)). A models file you
write (`@soot/model-registry`) always wins for the vendors it configures.
Prices for popular models come from a sourced catalog of official list prices (ADR-037);
refresh them with the [update-model-pricing prompt](skills/update-model-pricing/SKILL.md).
DeepSeek is optional and user-configured like any OpenAI-compatible provider (ADR-035 lifted
the ADR-016 hold); it is not a default. See
[`packages/provider-adapters/README.md`](packages/provider-adapters/README.md).

### Supported harnesses

**Claude Code (runner only), verified once.** soot ran tasks through the real Claude Code ACP
adapter in one recorded run on macOS (M6-04), and Claude Code called soot over MCP when asked
with `/soot` (then named `/universal-orchestrator`; mock agent); that is not yet a support matrix. `soot mcp` serves soot over MCP (tested with the official MCP SDK client, not
inside any product) and `soot install-skill` installs the universal skill into `.agents`,
`.claude` and `.grok` skill folders. `soot run --agent acp` runs tasks through an ACP agent
command you configure (one generic driver, tested only with soot's own mock ACP agent). `--agent claude-code` and `--agent codex` (M6-04/05) are runner profiles over that driver for the ACP adapter you install and sign in to; the Claude Code runner has one recorded real run (macOS, 2026-11-16, see the [installation guide](docs/guides/installation.md#claude-code-on-macos-the-verified-setup)); Codex is tested against simulated adapters only.

### IDE extension (Milestone 7, partial)

`apps/vscode-extension` is a thin, unpublished VS Code / Cursor extension that runs the soot CLI
and shows the task graph, active agents, models, escalations, failures and cost as text blocks,
with cancel-task and stop-run. It **has been run in VS Code** (1.144.0, macOS, mock agent only,
M7-01) and **not in Cursor**. Windsurf, Kilo Code and Copilot are not claimed. No compatibility
is claimed until tested.

### Local dashboard (optional)

soot is headless by default. `soot dashboard` starts an optional local page on 127.0.0.1
(port 8787; `--port <n>` to change it; `--open` to open a browser). Open the access link it
prints (on a terminal; otherwise it is in a 0600 file in the data dir); it holds an access
token. With `--agent api` (add `--apply` to land verified results), `--agent mock
--mock-script <file>` or `--agent acp`,
the landing page is a prompt box: pick a folder you allowed with
`soot dashboard allow <dir>`, type a prompt, press Enter, and it plans and runs right away,
showing each task's model, state and cost so far, with Stop. Without `--agent` it is
read-only. Overview and History show every recorded run: where tasks went, each task's
model, runner, tokens and cost. Unknown costs stay unknown and no savings are claimed. No
other command starts or loads it ([`apps/dashboard`](apps/dashboard/README.md), ADR-031,
ADR-038, ADR-039).

## Try it (no keys)

See [`docs/guides/installation.md`](docs/guides/installation.md): build this checkout, copy
`examples/demo-app` to a temp directory, and run
`soot run "<prompt>" --agent mock --mock-script mock-agent.json`. Also:
[providers](docs/guides/providers.md), [model routing](docs/guides/model-routing.md),
[security](docs/guides/security.md), [configuration](docs/guides/configuration.md).

## Quick start (contributors)

Requirements: Node.js 24 LTS or newer (`.nvmrc` pins 26, the current Active LTS) and pnpm 10.

```sh
pnpm install
pnpm run ci        # install, typecheck, lint, format check, test, build (scripts/ci.sh)
```

Individual steps: `pnpm run typecheck | lint | format:check | test | build`.

## Configuration

`SOOT_LOG_LEVEL` and `SOOT_DATA_DIR` configure soot (listed in `.env.example`). `soot` and
`soot mcp` load a `.env` from the current working directory if it is present; variables
already set in your shell win. Provider keys are read only by the provider adapters, from
the variable your model config names (`apiKeyEnv`) or a well-known one (`ANTHROPIC_API_KEY`,
`OPENAI_API_KEY`, `XAI_API_KEY`, `DEEPSEEK_API_KEY`; checked for presence only, ADR-043).
Details: [`docs/guides/configuration.md`](docs/guides/configuration.md). Never commit real keys.

## Example execution and cost optimization

To run it yourself, see [installation](docs/guides/installation.md) (`soot run`). The Milestone 1 flow (prompt → fixture decomposition →
graph → concurrent mock execution → persisted results) runs in
[`tests/m1-end-to-end.test.ts`](tests/m1-end-to-end.test.ts). Per-task routing of the spec's
fixture prompts under each policy, with explanations, runs in
[`tests/m3-routing-end-to-end.test.ts`](tests/m3-routing-end-to-end.test.ts) against a
fictional registry. Milestone 5 runs mock agents against real temporary git repositories,
with soot running `node --test`, `tsc` and lint on each task's diff, in
[`tests/m5-codebase-end-to-end.test.ts`](tests/m5-codebase-end-to-end.test.ts). The
target behavior is described in [`docs/specs/build-spec.md`](docs/specs/build-spec.md).

Savings are reported only from measured runs. The first benchmark
([`docs/benchmarks/2026-11-14.md`](docs/benchmarks/2026-11-14.md)) ran six prompts three times
each with real xAI and DeepSeek models. On the light and medium prompts that passed both ways,
soot's routing cost $0.0190 against $0.1288 for sending every task to `xai/grok-4.7` (85% less).
On the one high-complexity prompt both picked the same model, so routing saved nothing. It is
a small sample from two vendors; read the caveats before quoting it.

## Repository layout

See [`docs/guides/architecture.md`](docs/guides/architecture.md).

## Project tracking

[`docs/project/PROJECT_STATUS.md`](docs/project/PROJECT_STATUS.md) · [`docs/project/ROADMAP.md`](docs/project/ROADMAP.md) ·
[`docs/project/TASKS.md`](docs/project/TASKS.md) · [`docs/decisions/DECISIONS.md`](docs/decisions/DECISIONS.md) ·
[`docs/project/TECHNICAL_DEBT.md`](docs/project/TECHNICAL_DEBT.md) · [`docs/project/FUTURE_FEATURES.md`](docs/project/FUTURE_FEATURES.md) ·
[`CHANGELOG.md`](CHANGELOG.md)

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for setup, how to run CI, and how to pick
an open issue (including [`good first issue`](https://github.com/josephcake/soot/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)).
Also [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Security reports: [`SECURITY.md`](SECURITY.md).

## License

[MIT](LICENSE).

## Free models with FreeLLMAPI

No API keys or budget? [FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi) by
[@tashfeenahmed](https://github.com/tashfeenahmed) pools the free tiers of dozens of LLM
providers behind one OpenAI-compatible `/v1` endpoint, with automatic failover when one
is rate-limited. Run it locally, copy the unified key from its dashboard, and point soot's
`openai-compatible` adapter at it:

```json
{
  "version": 1,
  "providers": [
    {
      "id": "freellmapi",
      "kind": "openai-compatible",
      "baseURL": "http://localhost:3001/v1",
      "apiKeyEnv": "FREELLMAPI_KEY"
    }
  ],
  "models": [
    {
      "provider": "freellmapi",
      "modelId": "auto",
      "pricing": {
        "inputPerMTokUsd": 0,
        "outputPerMTokUsd": 0,
        "source": "https://github.com/tashfeenahmed/freellmapi",
        "asOf": "2026-11-14"
      }
    }
  ]
}
```

`auto` lets FreeLLMAPI pick the model; you can also name a specific one. Add
`"tier": "low"` to the model to keep it on light tasks while your paid keys take the hard ones
(ADR-043). FreeLLMAPI is a
separate project, meant for personal experimentation, and each provider's own free-tier
terms still apply.
