# Architectural Decision Log

Format: ID, date, context, decision, alternatives considered, consequences, reversibility.
Foundational decisions are never changed silently; a change gets a new entry that supersedes
the old one.

---

## ADR-001: Repository name `intelligent-agent-router`

- **Date:** 2026-11-12
- **Status:** Superseded by ADR-013 (project renamed to `soot`, 2026-11-12)
- **Context:** Build spec §15 suggests `intelligent-agent-router` and asks for one name used consistently.
- **Decision:** Use `intelligent-agent-router` for the repository and the `@intelligent-agent-router/*` npm scope.
- **Alternatives:** Other names may be proposed (spec allows it); none was compelling enough to deviate.
- **Consequences:** Package names, docs, and the default data dir (`~/.intelligent-agent-router`) use this name.
- **Reversible:** Yes, cheaply before first publish; expensive after npm/GitHub publish.

## ADR-002: pnpm workspace monorepo

- **Date:** 2026-11-12
- **Status:** Accepted
- **Context:** The spec suggests `pnpm-workspace.yaml` and requires packages that build and test independently.
- **Decision:** pnpm 10 workspaces over `apps/*` and `packages/*`; `packageManager` pinned; `engine-strict`.
- **Alternatives:** npm workspaces (weaker isolation, slower), Yarn Berry (PnP friction with tooling), Nx/Turborepo on top (unnecessary at this size; can be added later).
- **Consequences:** Strict dependency isolation, workspace links via `workspace:*`, a single lockfile.
- **Reversible:** Yes.

## ADR-003: TypeScript core with project references

- **Date:** 2026-11-12
- **Status:** Accepted
- **Context:** Spec §14 recommends TypeScript for the core so it is reusable across harnesses/IDEs; §19 requires strict typing and independent builds.
- **Decision:** Strict TypeScript (incl. `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), ESM/NodeNext, `composite` packages built with `tsc -b` via root project references. TypeScript pinned to 6.0.x because typescript-eslint 8 supports `<6.1`. Python adapters only where a Python ecosystem gives a clear advantage (none yet).
- **Alternatives:** Python core (weaker fit for VS Code/IDE extensions), Rust/Go core (higher contributor barrier), bundlers such as tsup (not needed for libraries yet), TypeScript 7 native compiler (blocked by lint tooling compatibility today).
- **Consequences:** Every package builds and is typechecked independently; upgrading to TS 7 is tracked in `docs/project/TECHNICAL_DEBT.md`.
- **Reversible:** Yes for tooling details; the TypeScript-core choice is foundational.

## ADR-004: Tooling — ESLint + Prettier + Vitest

- **Date:** 2026-11-12
- **Status:** Accepted
- **Context:** Milestone 0 requires linting, formatting, and a test framework.
- **Decision:** ESLint 10 flat config with typescript-eslint `strictTypeChecked` + `stylisticTypeChecked`, `eslint-config-prettier`; Prettier 3 for formatting; Vitest 5 with one project per package and a `repo` project for repository-level tests.
- **Alternatives:** Biome (single fast tool but no type-aware lint rules), Jest (slower ESM/TS story).
- **Consequences:** Type-aware lint uses `tsconfig.typecheck.json`; tests resolve workspace packages to source.
- **Reversible:** Yes.

## ADR-005: License MIT

- **Date:** 2026-11-12
- **Status:** Accepted (decided by Mochi, 2026-11-12). Replaces the earlier same-day draft that chose Apache-2.0.
- **Context:** The project must be genuinely open source and easy for companies to integrate into harnesses and IDEs.
- **Decision:** MIT License, `Copyright (c) 2026 the soot authors` (originally "the intelligent-agent-router authors"; updated by ADR-013), in `LICENSE` and every `package.json`.
- **Alternatives:** Apache-2.0 (the earlier draft; adds an explicit patent grant but is longer and has NOTICE obligations), MPL-2.0 / GPL (copyleft would discourage harness integrations).
- **Consequences:** Maximally permissive; no explicit patent grant. Contributors license contributions under MIT. `tests/repo-structure.test.ts` checks that `LICENSE` and all manifests agree.
- **Reversible:** Yes before outside contributions are accepted; afterwards requires contributor consent.

## ADR-006: Repository stays on the build box; no public GitHub yet

- **Date:** 2026-11-12
- **Status:** Superseded by ADR-032 (repository published on GitHub, 2026-11-12). Kept as written below for history.
- **Context:** Publishing has not been approved. Mochi decides on publishing after Milestone 0 is verified and clean.
- **Decision:** The repository lives only at `/workspace/soot` on the build box (moved from `/workspace/intelligent-agent-router` by ADR-013). Local git only: no remote, no push, no `gh repo create`. A GitHub Actions workflow is committed so CI is ready, and `scripts/ci.sh` runs identical checks locally. Commits use the local identity `Sweed <sweed@bots.local>`.
- **Alternatives:** Private GitHub repo now (still needs approval); no CI file until publish (loses CI-readiness).
- **Consequences:** Hosted CI has never run; local CI results are the only evidence (see `docs/project/TECHNICAL_DEBT.md`).
- **Reversible:** Yes — add a remote and push once Mochi approves.

## ADR-007: Intended MVP stack (intent, not built)

- **Date:** 2026-11-12
- **Status:** Superseded in part by ADR-019 (provider layer: Vercel AI SDK in-process instead of LiteLLM; SQLite driver: `node:sqlite`). Remaining direction stands; **nothing below is implemented yet**
- **Context:** Spec §14 and §20 suggest: TypeScript orchestration engine + LiteLLM + SQLite + git worktrees + universal agent skill, before IDE extensions.
- **Decision:** Plan the MVP around that stack: TypeScript engine (packages/*); LiteLLM or an equivalent OpenAI-compatible gateway for provider connectivity rather than hand-written clients for every provider; SQLite for local state; git worktrees for isolation; a universal agent skill (plus CLI/MCP) as the first integration surface. IDE extensions come after (Milestone 7). Exact library choices (e.g. SQLite driver, LiteLLM proxy vs. SDK) will be confirmed against Lumen's pre-implementation research and recorded as new ADRs.
- **Alternatives:** LangGraph or similar workflow engine (only if it adds value; avoid framework stacking), Postgres (contradicts local-first), building IDE extensions first (spec says not to).
- **Consequences:** Milestone sequencing in `docs/project/ROADMAP.md` follows this order.
- **Reversible:** Yes, component by component, via new ADRs.

## ADR-008: Six non-negotiable product principles

- **Date:** 2026-11-12
- **Status:** Accepted (foundational)
- **Context:** Joseph's build spec closes with six principles to establish before implementation.
- **Decision:** Every milestone must uphold:
  1. **BYOK first** — users bring their own API keys; the project never resells model access.
  2. **Local-first** — orchestration state, credentials, and project context stay on the user's machine by default.
  3. **No vendor lock-in** — models/providers and IDEs/harnesses are independently replaceable.
  4. **Task-level billing** — track the cost of every individual task, including escalations.
  5. **Capability benchmarks** — a feedback loop measuring which models actually succeed at which tasks.
  6. **Safe concurrency** — git worktrees or equivalent isolation so agents never overwrite each other.
- **Alternatives:** Hosted orchestration / managed keys (rejected: contradicts 1–2).
- **Consequences:** Cloud hosting, accounts, and subscription billing are out of scope (`docs/project/FUTURE_FEATURES.md`). The task graph, execution state, and file-conflict management are first-class engine concerns. Milestone 0 reflects this only in config (`SOOT_DATA_DIR` local default, no key handling) and docs.
- **Reversible:** No — changing any of these requires an explicit, documented decision by Joseph.

## ADR-009: UI and graph presentations stay simple, pixelated, and Lego-block modular

- **Date:** 2026-11-12
- **Status:** Accepted (standing constraint; decided by Joseph, relayed by Mochi)
- **Context:** The spec calls for a cost/performance dashboard, task-graph visualization, and IDE extension views (Milestones 5–7). Polished custom UIs are expensive to build and to change, and would pull effort away from the core engine.
- **Decision:** All future UI and graph presentations — dashboards, task-graph views, IDE extension panels — are deliberately simple and pixelated, built as small interchangeable "Lego block" pieces rather than a polished custom interface. Improvements should come from swapping or adding blocks, not redesigning a bespoke UI. No UI work happens in Milestone 0.
- **Alternatives:** A polished, branded custom interface (rejected: costly to iterate, encourages scope creep); no UI at all (rejected: the spec requires visibility into tasks, models, and cost).
- **Consequences:** UI components must consume plain data produced by the core (task graph, events, costs) so blocks stay replaceable and the core stays UI-independent. Visual polish is out of scope unless this decision is revisited.
- **Reversible:** Yes, but only by an explicit new decision from Joseph.

## ADR-010: TypeScript monorepo managed with pnpm (confirmation)

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi)
- **Context:** Mochi asked for the language/monorepo choice to be recorded as a single binding decision.
- **Decision:** The project is a TypeScript monorepo managed with pnpm workspaces. Details in ADR-002 (pnpm) and ADR-003 (TypeScript).
- **Alternatives:** See ADR-002 and ADR-003.
- **Consequences:** New components are added as workspace packages, not as separate repositories.
- **Reversible:** Costly after Milestone 1; requires a new ADR.

## ADR-011: No spending, no paid APIs, no minted keys; mocks and local fixtures until BYOK

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi)
- **Context:** Development happens before any user has supplied their own provider keys, and no budget is approved.
- **Decision:** No spending, no paid API calls, and no minting or requesting of API keys during development. Tests and demos use mocked providers and local fixtures (local model runtimes are acceptable when free). Real-provider execution happens only when a user brings their own keys, through opt-in tests.
- **Alternatives:** Project-owned test keys (rejected: costs money, violates BYOK).
- **Consequences:** Milestone 2's "works with real API credentials" exit criterion cannot be verified until BYOK keys are provided; such tasks will be marked partially verified, not complete.
- **Reversible:** Only by explicit approval from Mochi/Joseph.

## ADR-012: Prefer the smaller extensible approach; escalate blockers to Mochi

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi)
- **Context:** Avoid stalls and over-engineering during incremental development.
- **Decision:** When two approaches would both work, pick the smaller one that stays extensible and keep moving; record it here if it is foundational. Blockers are escalated to Mochi, not Joseph.
- **Alternatives:** Pausing for review on every design fork (slow); building the most general abstraction up front (contradicts spec §19 "avoid unnecessary abstractions").
- **Consequences:** Expect small, revisable decisions; foundational ones still get ADRs.
- **Reversible:** Yes.

## ADR-013: Project renamed to `soot`

- **Date:** 2026-11-12
- **Status:** Accepted (decided by Joseph, relayed by Mochi). Supersedes ADR-001.
- **Context:** Joseph renamed the project to `soot`, after the black dust bunnies (soot sprites) from Studio Ghibli. The previous name `intelligent-agent-router` is retired.
- **Decision:** The repository, root package, and npm scope are `soot` and `@soot/*` (e.g. `@soot/cli`, `@soot/core`, `@soot/planner`, `@soot/task-graph`). The working copy moved from `/workspace/intelligent-agent-router` to `/workspace/soot` with git history intact. Environment variables are renamed from `IAR_*` to `SOOT_*` (`SOOT_LOG_LEVEL`, `SOOT_DATA_DIR`); the default data dir is `~/.soot`, and the git-ignored local state dir is `.soot/`. The license copyright line becomes `Copyright (c) 2026 the soot authors`. The original specs under `docs/specs/` are historical and keep the original title.
- **Alternatives:** Keep `intelligent-agent-router` (rejected by Joseph); keep `IAR_*` env vars for compatibility (rejected: nothing was released, so there are no users to break).
- **Consequences:** All package names, imports, docs, tests, and tracking files say `soot`. No published artifacts existed, so the rename had no external impact. License (MIT), pnpm TypeScript monorepo, box-only repo, mocks-until-BYOK, and the Lego-block UI rule are unchanged.
- **Reversible:** Yes, cheaply until first publish.

## ADR-014: License stays MIT (reconfirmed)

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi, binding call on Lumen's research questions)
- **Context:** Lumen's pre-implementation research asked whether the license should change.
- **Decision:** No change. MIT as in ADR-005.
- **Alternatives:** Apache-2.0 (see ADR-005).
- **Consequences:** None; the tree already matches.
- **Reversible:** As ADR-005.

## ADR-015: soot may launch the user's own installed, signed-in CLIs

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi). Not implemented (harness execution is Milestone 6).
- **Context:** Harness CLIs (e.g. Claude Code, Codex) can run tasks on the user's machine using the user's own subscription or keys.
- **Decision:** soot may launch CLIs the user has already installed and already signed in to, on the user's own machine, using only that local install and existing login. soot never offers or performs a login flow, never bundles proprietary agent SDKs, never bypasses the host's approval prompts, and never brands itself as the vendor's product.
- **Alternatives:** Bundling vendor SDKs (rejected: licensing, lock-in); soot-managed logins (rejected: credential handling, BYOK/local-first).
- **Consequences:** Harness adapters detect an existing install and session and fail clearly if absent. Proprietary SDKs, if ever used, are optional peer dependencies only (ADR-019).
- **Reversible:** Only by a new decision from Mochi/Joseph.

## ADR-016: DeepSeek excluded from the default MVP path pending data-residency review

- **Date:** 2026-11-12
- **Status:** Superseded by ADR-035 (Joseph reviewed data residency and lifted the hold, 2026-11-12). Originally Accepted (Mochi).
- **Context:** Sending user code to DeepSeek's hosted API raises data-residency questions Joseph has not reviewed.
- **Decision:** DeepSeek is not part of the default MVP routing path and is not used in any demo or test that would send code to its API, until Joseph reviews data residency. The model registry may still list DeepSeek models as metadata.
- **Alternatives:** Include by default (rejected until review); drop entirely (unnecessary: listing is harmless).
- **Consequences:** Default routing policies (M3) must exclude DeepSeek-hosted endpoints; any opt-in must be explicit.
- **Reversible:** Yes, after Joseph's review.

## ADR-017: First providers are Anthropic and OpenAI (Milestone 2), mocks until BYOK

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi). Not implemented (Milestone 2).
- **Context:** Milestone 2 needs two independent providers behind the provider abstraction.
- **Decision:** Implement Anthropic and OpenAI first, behind the provider abstraction, tested with mocks. No real paid calls and no spending until Joseph provides BYOK keys (ADR-011).
- **Alternatives:** Google, OpenRouter, or local runtimes first (later).
- **Consequences:** Milestone 2's real-credential exit criterion stays blocked on BYOK keys.
- **Reversible:** Yes.

## ADR-018: Never auto-approve; pause for approval or refuse the task

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi). Partially reflected in Milestone 1: the scheduler has no approval bypass; approval handling arrives with real runners.
- **Context:** Headless agents and harness CLIs can ask for approval (destructive commands, file writes outside scope). Spec §13 forbids bypassing host permissions.
- **Decision:** soot never auto-approves. When a user can answer, the task pauses until they approve or deny. When the run is unattended and no approval can be collected, that task is refused (it does not succeed); independent tasks may continue.
- **Alternatives:** Auto-approve within a sandbox (rejected); fail the whole run (rejected: unrelated work is lost).
- **Consequences:** Runners must surface approval requests as a distinct outcome. In Milestone 1 terms, a refused task ends as not-succeeded and its dependents are skipped while independent tasks continue, which the scheduler already does.
- **Reversible:** Only by a new decision from Mochi/Joseph.

## ADR-019: Architecture direction after Lumen's research

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi). Supersedes the LiteLLM and SQLite-driver parts of ADR-007. Mostly not implemented yet.
- **Context:** Lumen's research compared provider layers, state engines, harness protocols, and isolation strategies.
- **Decision:**
  - **Provider layer:** Vercel AI SDK in-process. LiteLLM is not a required dependency; an OpenAI-compatible endpoint may be supported later as an option.
  - **Model registry:** thin (metadata + capabilities + pricing), no heavy framework.
  - **State:** a SQLite-backed task state machine, not a workflow engine. Driver: Node's built-in `node:sqlite` (no native addon, no extra dependency). Used from Milestone 1 (`@soot/context-manager`).
  - **Harness protocol:** ACP (Agent Client Protocol).
  - **Isolation and integration:** write-scope leases; one git worktree per write task from a pinned base commit; soot runs the tests itself for evidence; merges go through a single queue.
  - **Not adopted for M1–M5:** the experimental AI SDK harness packages.
  - **Proprietary SDKs:** optional peer dependencies only, never bundled.
  - **Repository layout:** keep the current monorepo packages; do not collapse packages just to reduce their number.
- **Alternatives:** LiteLLM proxy/SDK (extra runtime, Python dependency); LangGraph or similar workflow engine (framework stacking); `better-sqlite3` (native addon); MCP as the only harness protocol (still usable for tools).
- **Consequences:** Milestone 1 declared file sets (`files.read`/`files.write`) and the scheduler's conflict serialization are the precursor of write-scope leases (M5). The provider abstraction in M2 wraps the AI SDK; tests use mocks.
- **Reversible:** Component by component, via new ADRs.

## ADR-020: Minimal soot-owned API executor for trivial tasks only

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi). Not implemented (after Milestone 2).
- **Context:** Some tasks (e.g. change a CSS value) are too small to justify launching a full harness.
- **Decision:** soot may run a minimal executor for trivial, tightly scoped tasks: the model returns structured edits, and soot applies them in the task's worktree under the same leases, worktrees, and evidence tests as any other task. No general shell access and a tight file allowlist (the task's declared write set). This is not a competing coding assistant.
- **Alternatives:** Always delegate to a harness (heavier for trivial edits); a general-purpose agent loop (rejected: competes with harnesses, larger attack surface).
- **Consequences:** The executor's output must be an `AgentResult` like any runner's; edits outside the declared write set are rejected.
- **Reversible:** Yes.

## ADR-021: Milestone 1 implementation choices

- **Date:** 2026-11-12
- **Status:** Accepted (Sweed, under ADR-012: smaller extensible option)
- **Context:** Milestone 1 needed a task contract with JSON Schema, a graph engine, a scheduler, persisted state, and cost records, with mocks only.
- **Decision:**
  - **Contracts:** `zod` 4 is the single source for runtime validation and JSON Schema (`z.toJSONSchema`, draft 2020-12). Generated schemas are committed in `packages/task-graph/schema/` and a test fails if they drift. Objects are strict; agent-result text is length-capped so transcripts cannot enter shared state. `zod` is the only new runtime dependency (no transitive dependencies).
  - **File conflicts:** tasks the planner left unordered whose declared files overlap (write/write or read/write; a trailing `/` marks a directory) are serialized in declaration order with recorded implicit edges, never run concurrently. This is the Milestone 1 precursor of write-scope leases (ADR-019).
  - **Scheduler:** in-process, bounded concurrency, declaration-order start. `succeeded` means the agent reported success with a valid result; evidence-based verification is Milestone 5. A non-succeeded task skips its transitive dependents; independent tasks continue (matches ADR-018's refusal semantics). No retries or escalation in M1 (Milestone 4). Cancellation does not wait for runners that ignore the abort.
  - **State:** `node:sqlite` (built into Node ≥ 22.13; no native addon), one file `soot.sqlite` in `SOOT_DATA_DIR`, WAL + `synchronous = FULL`, synchronous journal writes from the scheduler. Attempts left `running` by a dead process are closed as `interrupted` on restart and re-run with the next attempt number.
  - **Cost records:** estimates and actuals use distinct branded types; unknown costs stay `null`.
  - **Labels:** packages with real Milestone 1 code export `IMPLEMENTATION_STATUS = 'partial'`; the mock runner's `kind` is `mock-test-double` and its results are prefixed `[mock]`.
- **Alternatives:** hand-written validators plus a hand-written JSON Schema (two sources that drift); Ajv (validation only, schema still hand-written); `better-sqlite3` (native build); failing graph construction on file conflicts instead of serializing (forces the planner to order everything).
- **Consequences:** Packages build and test independently; the kill/restart test builds the packages and runs them in a child process.
- **Reversible:** Yes, each part independently.

## ADR-022: Milestone 2 implementation choices (provider connectivity, mocks only)

- **Date:** 2026-11-12
- **Status:** Accepted (Sweed, under ADR-012: smaller extensible option)
- **Context:** Milestone 2 needs one provider abstraction, Anthropic and OpenAI adapters (ADR-017), a thin registry, availability and fallback, sourced pricing, and credential isolation. ADR-011 rules out real keys and paid calls, so everything is verified against mocks. Lumen's research (`docs/research/2026-11-12-soot.md` §3, §4, §6) informed the details.
- **Decision:**
  - **AI SDK, pinned exactly:** `ai@7.0.170`, `@ai-sdk/anthropic@4.0.102`, `@ai-sdk/openai@4.0.115`, `@ai-sdk/openai-compatible@3.0.90`, `@ai-sdk/provider@4.0.37`, all dependencies of `@soot/provider-adapters` only. Exact pins are a supply-chain measure (research §6). No `@ai-sdk/harness` or other experimental packages (ADR-019). No LiteLLM. No proprietary agent SDKs.
  - **Model objects only, never string ids:** a bare string model in the AI SDK routes through the hosted Vercel gateway. `AiSdkModelClient` rejects strings, and adapters always build provider model objects.
  - **OpenAI uses Chat Completions** (`openai.chat()`), the same wire format as OpenAI-compatible endpoints. The Responses API is deferred.
  - **soot owns retries:** SDK retries are off (`maxRetries: 0`). `withRetries` makes at most 3 attempts by default. It honours `retry-after-ms`/`retry-after` (seconds or HTTP date, capped at 30 s) and otherwise uses exponential backoff with half jitter. That fallback matters because Anthropic 429s may omit `retry-after`. Streams are retried only before their first event, so output is never replayed.
  - **Error taxonomy:** every failure becomes a `ProviderError` with a `kind` (429 → `rate-limited`; 401/403 → `auth`; 408 → `timeout`; ≥ 500 including 529 → `unavailable`; other 4xx → `invalid-request`), plus `status` and `retryAfterMs`. It carries no raw cause, headers, or body, and its message is scrubbed of the key.
  - **Structured output is validated on receipt** against the caller's zod schema. A response that ignores the schema becomes `invalid-output`, because research §3 found silently ignored capabilities to be a pattern. Tool names must be portable snake_case.
  - **Fallback is soot's, not the SDK's:** `generateWithFallback` marks provider-level failures (outage, rate limit after retries, timeout, auth) in `ProviderHealth` with a cooldown (outage 60 s, rate limit = retry-after or 30 s, auth until fixed) and tries the next candidate. Request-level failures and aborts do not fall back.
  - **Registry:** soot ships no model names and no prices. Users configure them. Unknown metadata is `null`. Prices are per million tokens and require `source` and `asOf`. Cost estimates and actuals keep distinct branded types (ADR-021), and cached tokens without a cache price give an unknown actual rather than a guess. Discovery (`GET /models`) only adds unselectable entries with unknown metadata, and models the provider no longer lists are excluded from selection.
    - _Note (ADR-037, 2026-11-13):_ soot now ships a sourced price catalog (prices only, no model names or defaults) that fills in prices for configured models with none.
  - **DeepSeek (ADR-016):** any provider whose id or base URL host is DeepSeek is `restricted`. Restricted and `listed-only` providers are excluded from selection, and `createModelClient` / `discoverModelIds` refuse them before any network access.
    - _Note (ADR-035, 2026-11-12):_ the hold is lifted. There is no `restricted` reason or `providerRestriction` any more; only `listed-only` providers are excluded and refused. A DeepSeek provider configured like any other is selectable and callable.
  - **Credentials:** keys are read in one place, the adapter layer (`readApiKey` in `createModelClient` and `discoverModelIds`), from the variable a config names (`apiKeyEnv`, validated as a variable name). The key is passed to the SDK factory and kept privately only as a redaction pattern. Clients serialize to `{ref, adapter}`. A repo guard test fails if production code elsewhere reads a key variable. Explicit keys are always passed to SDK factories, so they never fall back to reading `process.env` themselves.
  - **AI SDK warning logging is off by default** (`globalThis.AI_SDK_LOG_WARNINGS ??= false`). Warnings are returned on responses, scrubbed, instead of printed.
  - **Health is in memory** for Milestone 2. Persisting it is debt.
  - **Local endpoints** use the generic OpenAI-compatible adapter. The live test probes only `127.0.0.1:11434` (Ollama) and `127.0.0.1:1234` (LM Studio) and is skipped when neither is listening.
- **Alternatives:** the SDK's built-in retries (not rate-limit-aware and not observable in tests); hand-written HTTP clients per provider (more code, more drift); the OpenAI Responses API first (different wire format from compatible endpoints); a bundled model catalogue with prices (goes stale and would be guessed).
- **Consequences:** Provider behaviour is covered by one contract suite that runs against the mock test double and each adapter over a scripted `fetch`. Real-provider behaviour is unverified until M2-07 (BYOK).
- **Reversible:** Yes. The `ModelClient` interface isolates callers from the AI SDK.

## ADR-023: Milestone 3 implementation choices (task-level routing)

- **Date:** 2026-11-12
- **Status:** Accepted (Sweed, under ADR-012: smaller extensible option)
- **Context:** Milestone 3 needs per-task model selection that is cheap where possible, strong where needed, explainable, and policy-driven (build spec §5). There is no model-backed planner yet, no real provider runs (M2-07 Blocked), and soot must never hardcode model names or guess metadata.
- **Decision:**
  - **Heuristic evaluation:** `evaluateTask` starts from the planner's declared complexity and only raises it. `debugging`, security and architecture work raise it to at least medium. More than 50k planned tokens means at least medium, and more than 150k means high. A small rule table maps the open task-capability vocabulary onto model capabilities. Every task needs `tools` and `structuredOutput`, because soot's API executor uses tool calls and validated results. Security, architecture and data-migration work is _high-risk_ and uses the `high` reliability threshold. Every rule that fires is recorded as a reason. Unmapped capabilities are reported, not guessed. A model-backed evaluator can replace this behind `TaskProfile`.
  - **Reliability = configured prior ⊕ measured history.** Model config gains optional `reliability: {low, medium, high, source}`, which is unknown by default and needs a source when set. History blends in as (prior·k + successes)/(k + attempts), with k = 5. Without a prior, history counts after 3 attempts. Only succeeded and failed attempts count; cancelled and blocked ones say nothing about the model. Unknown reliability is excluded unless a policy allows it.
  - **Policies are one validated structure.** Economy, Balanced and Quality are presets; Custom is a preset plus overrides.
    - Economy: cheapest model at thresholds 0.60/0.70/0.80.
    - Balanced: lowest estimated cost per success (cost ÷ p) at 0.75/0.85/0.90, so a slightly pricier but more reliable model can win.
    - Quality: highest reliability at 0.85/0.90/0.95, and the only preset that allows unpriced models.
    - Custom can also set provider allow and deny lists, local-only, a per-task cost cap, the prior weight, and what to do when nothing qualifies.
    - These numbers are defaults, not measurements.
  - **No silent fallbacks.** If no model meets the threshold, the decision is `unroutable` with a reason, unless the policy opts into `onNoQualifying: 'most-reliable'`.
  - **Filtering reuses `ModelRegistry.select`**, which covers capabilities (unknown counts as missing), context window, availability, and restricted (DeepSeek) and listed-only providers. The router adds checks for max output tokens, price, the cost cap and reliability.
    - _Note (ADR-035, 2026-11-12):_ the restricted (DeepSeek) check is gone; a configured DeepSeek model is filtered like any other.
  - **Costs are estimates end to end.** Costs come from the registry's sourced list prices, are typed `EstimatedUsd`, and are labelled `kind: 'estimate'`. Routing never writes into a task's planner estimate or into actuals.
  - **Explanations:** every decision lists every registry model with its outcome (selected, eligible, below threshold, or excluded), estimate, reliability and exclusion reasons, plus a one-sentence reason. `RoutingLog` in `@soot/observability` stores entries in memory and renders text and JSON Lines.
  - **Routing is pure and per task:** `routeTasks` maps `routeTask` over the tasks independently. The router calls no model.
- **Alternatives:** a single quality score per model (cannot express "fine for CSS, unreliable for debugging"); ranking without thresholds (cannot meet "cheapest above a reliability threshold"); LLM-based complexity scoring now (needs real providers, M2-07); built-in benchmark priors (would be guesses or go stale).
- **Consequences:** Routing quality depends on the user's priors until history accumulates. The fixture registry in tests is fictional. Latency is not considered yet.
- **Reversible:** Yes. The evaluator, policy presets and blending formula are each isolated.

## ADR-024: Milestone 4 implementation choices (adaptive execution, mocks only)

- **Date:** 2026-11-12
- **Status:** Accepted (Sweed, under ADR-012: smaller extensible option)
- **Context:** Milestone 4 must escalate failing or doubtful work to a stronger model mid-flight with its findings, leave unrelated tasks alone, bound every loop, downgrade after planning, recover from provider failures, and cancel cleanly (build spec §6, §17 Tests 3 and 6). Real providers are unavailable (M2-07 Blocked), so everything is verified with mock agents and the fictional routing registry.
- **Decision:**
  - **Mechanics vs decisions.** The `@soot/agent-runtime` Scheduler owns mechanics: attempts, per-attempt timeouts (`attemptTimeoutMs`), retry timers, cancellation, and journaling. A pluggable `AttemptSupervisor` (`plan` before each attempt, `review` after it) owns decisions. `SINGLE_ATTEMPT` is the default and keeps Milestone 1 behaviour. `@soot/escalation`'s `AdaptiveSupervisor` is the real one. Waiting retries hold no concurrency slot.
  - **Decisions are pure and replayable.** `nextStep(task, record, earlier, config)` derives the next step from attempt history alone, so `plan` can recompute after a restart what `review` decided before it. History (assignment, failure, review per attempt) is persisted in `soot.sqlite` (schema v2, `attempt_details`, in-place v1→v2 migration) and fed back via `previousAttemptRecords`, so limits and context survive restarts.
  - **Signals come from the agent's structured result.** `AgentResult.signals` (optional) carries `confidence`, `complexity` (`higher` = harder than planned), `toolErrors`, `unmetCriteria`, and `planReady`. Triggers: repeated failure, unexpected complexity, unmet criteria, low confidence (< 0.6), tool errors (≥ 3), token blowup (> 3× planned), invalid output, crash. A "succeeded" result with low confidence or unmet criteria is not accepted (recorded as `rejected`) and escalates.
  - **Failure policy.**
    - Rate limit / timeout: retry the same model after `retry-after` or exponential backoff (1 s doubling, 30 s cap), up to 2 times, then fall back to another provider and mark the provider rate-limited for its cooldown.
    - Outage / auth: fall back to another provider immediately; mark provider health.
    - Reported failure, invalid output, crash: escalate at once if a strong trigger fired (complexity, unmet criteria, confidence, tool errors, token blowup); otherwise retry the same model once, then escalate as repeated failure.
    - Blocked: fail (needs human input; another model would not help). Never auto-approve (ADR-018).
  - **Escalation = re-route one tier up.** Each escalation raises the routing complexity by one level and routes through `@soot/model-router` with the run's policy and health, then picks the first usable candidate that is untried, not on a failed provider, and strictly more reliable at the new tier than the previous model. If none qualifies at the threshold, a below-threshold stronger model may be used; otherwise the task stops with a reason. DeepSeek stays excluded by the registry.
    - _Note (ADR-035, 2026-11-12):_ DeepSeek is no longer excluded; listed-only providers still are.
  - **Context transfer** passes `priorAttempts` (attempt, model, outcome, summary, structured findings, failure message, the supervisor's note) to the next attempt. Never transcripts or credentials.
  - **Bounds:** max 5 attempts per task, max 2 escalations, optional per-task and per-run USD budgets. Spend counts reported actual cost, else the routed estimate; in-flight attempts reserve their estimate so concurrent tasks cannot overspend the run budget. An attempt whose cost cannot be estimated is refused when a budget is set.
  - **Downgrade** applies when a task starts and a prerequisite result has `signals.planReady`: route one tier lower and switch only if the model differs and the estimate drops by ≥ 30%. High-risk work (ADR-023) is never downgraded. Every skip is recorded with its reason.
  - **Explainability:** every assign, retry, fallback, escalate, downgrade, downgrade-skipped, accept, fail, and stop is an `AdaptiveEvent` with a readable reason; each attempt's assignment reason is persisted.
  - **Defaults are choices, not measurements.** All thresholds are in `EscalationConfigSchema`.
- **Alternatives:** escalation inside the scheduler (mixes policy into mechanics, hard to test); restarting the whole run on failure (violates "unrelated tasks not restarted"); LLM-judged confidence (needs real providers, M2-07); mid-attempt model switching (needs a streaming agent loop; deferred).
- **Consequences:** Trigger quality depends on agents reporting honest signals until Milestone 5 verifies evidence. Provider health and success history remain in memory. Downgrade happens only at task start.
- **Reversible:** Yes. The supervisor is an interface; thresholds are config.

## ADR-025: Milestone 5 implementation choices (codebase integration and safety)

- **Date:** 2026-11-12
- **Status:** Accepted (Sweed, under ADR-012: smaller extensible option)
- **Context:** Milestone 5 must let several tasks change a real repository safely, detect conflicts, report integration failures, and run the relevant checks itself so that "complete" means soot-verified evidence (build spec §8, §13; ADR-014…ADR-020). Real providers are unavailable (M2-07 Blocked) and harness runners are M6, so agents are mocks that write files into the worktree they are given; everything else (git, checks, merges) is real.
- **Decision:**
  - **One wrapper, no scheduler changes.** `runCodebaseWorkflow` (`@soot/integrations`) wraps any `AgentRunner` in an `IsolatedTaskRunner`. The M1 scheduler and the M4 supervisor are unchanged; soot's verdict is folded back into the result the supervisor reviews.
  - **Worktrees from a pinned base.** Opening a run refuses a dirty working tree and pins `HEAD`. Each task gets `soot/<run>/<task>` in a worktree under `SOOT_DATA_DIR/worktrees/<run>/`, outside the repo; a retry resets the same worktree (`reset --hard`, `clean -fdx`). A dependent's base is the pinned base merged (merge-tree, no checkout) with its prerequisites' verified commits. Write leases (`WriteLeases`) are acquired per write set; overlapping leases are refused. Cleanup removes this run's worktrees in `finally` and deletes only branches already integrated into the user's tree.
  - **soot reads the real diff.** After an attempt soot commits the worktree with its own identity and lists changes with `git diff --name-status --no-renames`. Files outside the lease → `out-of-scope`; a write task with no changes → `no-changes`; deletions need a `delete-files` approval. Agent-reported evidence and patches are kept as claims only.
  - **soot runs the checks.** Project checks (test, typecheck, lint) and per-task acceptance commands come only from configuration, run as argv without a shell, with an executable allowlist, a denylist of destructive programs and git subcommands, a timeout, and an environment scrubbed to PATH/HOME/locale/TMP (no keys, no `NODE_OPTIONS`). Output tails are redacted and marked untrusted. A task is `verified` only when every required check passed on its commit; read-only tasks with no acceptance command are `unverified`, which counts as incomplete.
  - **Failed verification feeds M4.** `failed-validation`, `out-of-scope` and `no-changes` become a `failed` result with soot's finding, so the supervisor retries or escalates with that finding as context. A refused approval becomes `blocked` (terminal; another model would not help).
  - **Serial integration.** Verified tasks are integrated in dependency order onto the current `HEAD` with `git merge-tree --write-tree` and `commit-tree` (no checkout, no index). A conflict is recorded with its paths and the task's branch is kept; the rest continue. Overlapping changes across diffs are reported separately. The merged result gets final validation in a detached worktree.
  - **The user's working tree moves only by fast-forward,** and only after final validation passed, an explicit `integrate-into-working-tree` approval, a clean tree and an unchanged `HEAD`. Otherwise the result stays on `soot/<run>/integration` and the report says why.
  - **Approvals are never automatic (ADR-018).** `ApprovalGate` has two implementations: `UNATTENDED_APPROVALS` answers `unavailable` (the task is refused, independent tasks continue) and `InteractiveApprovalGate` waits until a person answers `approved` or `denied` (cancel → `unavailable`). There is no approve-all gate. Agents ask through the same gate (`TaskPermissions`).
  - **Audit log.** `AuditLog` (`@soot/observability`) appends redacted JSON Lines (mode 0600) to `SOOT_DATA_DIR/audit/<run>.jsonl` for worktrees, leases, attempts, scope violations, commands run or refused, approvals, verdicts, integration and working-tree updates, and flagged untrusted content.
  - **Untrusted content.** `buildAgentContext` (`@soot/context-manager`) separates trusted task fields from fenced untrusted blocks (dependency results, prior attempts, tool output), with fence tags neutralised and a heuristic injection scan. Permissions in the packet come only from the task (write set, no agent commands, approval mode); nothing in untrusted text can change scope, approvals or verdicts.
  - **Cost report.** `buildCostReport` lists per task and in total the planner estimate, the sum of routed per-attempt estimates, and actual usage as reported by the runner, side by side and never mixed; unpriced or missing usage makes the actual unknown rather than zero. Per-attempt lines show the escalation path.
  - **Outcome feedback.** Each soot verdict with its model and tier is stored in `soot.sqlite` (schema v3, `model_outcomes`, migrated in place). Only soot verdicts count (verified → success; failed-validation, out-of-scope, no-changes, agent failure → failure). They feed `historyFromAttempts` and change later routing.
  - **Structured edits (ADR-020).** `applyStructuredEdits` is the only write primitive for a future soot-owned API executor: whole-file writes and deletes inside the write set, all-or-nothing, size and count caps, no `..`, absolute paths, `.git` or symlink escapes.
- **Alternatives:** applying patches in the user's tree (risks the user's work; no isolation); `git merge` with checkout for integration (touches an index and can leave a half-merged tree); trusting agent evidence (forbidden by ADR-018); a shell for checks (injection); an LLM injection classifier (needs providers; heuristic for now); storing the audit log in SQLite (append-only file is simpler and survives store corruption).
- **Consequences:** Completion now means soot evidence. There is no OS sandbox: a runner that writes outside its worktree is not seen in the diff, so real runners must be confined by the host harness or a sandbox (M6+). Checks run whatever the configuration lists, inside the allowlist. Injection detection is heuristic and only informs; safety comes from permissions not depending on untrusted text.
- **Reversible:** Yes. Each piece (gate, runner wrapper, integrator, report) is an interface or a function.

## ADR-026: Milestone 6 implementation choices (CLI, MCP server, universal skill)

- **Date:** 2026-11-12
- **Status:** Accepted (Sweed, under ADR-012: smaller extensible option)
- **Context:** Milestone 6 makes orchestration invocable from existing harnesses (build spec §2, §15). Real providers need BYOK keys (M2-07, Blocked) and no harness runner exists, so this milestone can only deliver the invocation surfaces, tested against fixtures and the scripted mock agent. Mochi's brief: CLI, skill, MCP server and docs; Claude Code / Codex not claimed; no proprietary SDKs; never auto-approve.
- **Decision:**
  - **One service, two surfaces.** `OrchestrationService` (`@soot/harness-adapters`: run, status, cost, models, stop; each returns text plus JSON) is implemented once by `SootEngine` in `apps/cli` and exposed by the CLI and by the MCP server. The engine is the reusable entry point TECHNICAL_DEBT called for: load config and registry, decompose (recorded fixtures only), load routing history from `model_outcomes`, build the M4 supervisor, call `runCodebaseWorkflow`, save the report.
  - **Binary `soot`** (the spec's `orchestrator`, renamed with the project). Commands: `run`, `models`, `status`, `config`, `cost`, `stop`, plus `install-skill`, `mcp`. Text by default, `--json` for machines. Exit codes: 0 complete, 1 error, 2 incomplete, 3 cancelled. No UI.
  - **No pretend runner.** `soot run` needs `--agent mock --mock-script <file>` and labels the run as a fixture/test-double run in its output and report. Without it, it refuses and says why (M2-07, no harness runner).
  - **Project config `soot.config.json`**, committed with the project and strict: model registry path, policy, checks, per-task acceptance commands, protected paths, allowed executables, concurrency, timeouts, escalation limits, extra fixtures. Commands come only from it. The config, registry, fixtures and mock script are added to the protected paths automatically.
  - **Protected paths (M5 gap fix).** `IsolatedTaskRunner` now fails a task as `out-of-scope` when it changes a protected path even inside its lease, so acceptance tests and soot config cannot be weakened by the task under test.
  - **Approvals.** The CLI asks on the terminal one question at a time (`y`/`yes` approves; anything else or EOF denies). Without a terminal, or with no `--interactive`, it is unattended: approvals are unavailable and the work is refused. There is no approve-all flag. The MCP server is always unattended for now (no elicitation): results wait on `soot/<run>/integration`.
  - **Stop is a request, not a kill.** A running `soot run` holds `<data>/control/<run>.lock` and polls for `<run>.stop`; `soot stop` writes the request, and the run cancels through the M4 cancellation path. SIGINT in the running process does the same.
  - **Reports** are saved as `<data>/reports/<run>.json`; `soot cost` rebuilds the cost report from stored attempts, keeping estimates and reported actuals apart (mock actuals are labelled fictional).
  - **MCP** uses the official MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, Apache-2.0; `@modelcontextprotocol/client` for tests only). MCP is an open protocol, not a proprietary agent SDK. Tools: `soot_run`, `soot_status`, `soot_cost`, `soot_models`, `soot_stop`, with zod input schemas and read-only hints. The prompt is passed verbatim. ACP remains the planned protocol for soot to drive harness agents (M6-04/05), not implemented.
  - **Universal skill** `skills/universal-orchestrator/SKILL.md` (Agent Skills format: `name`, `description`). It tells the host agent to pass multi-part requests verbatim to `soot_run` (or the CLI), never to approve for the user, and to trust soot's verdicts. `soot install-skill --target <dir>` copies it into `.agents/skills`, `.claude/skills` and `.grok/skills` under the target only; it never defaults to the home directory and never overwrites a changed copy without `--force`.
  - **Harness support is declared, not claimed.** `HARNESS_SUPPORT` lists Claude Code, Codex and Grok as `not-implemented`, `verifiedEndToEnd: false`. A future runner may launch a CLI the user already installed and signed in to; soot will not bundle proprietary SDKs, offer login, bypass host approvals or brand itself as the vendor's product.
- **Alternatives:** a long-running daemon for status/stop (more moving parts than files in the state dir); MCP elicitation for approvals (not supported uniformly by clients; deferred); a CLI flag that auto-approves (forbidden by ADR-018); bundling vendor agent SDKs to drive harnesses (forbidden); model-backed decomposition (needs M2-07).
- **Consequences:** soot is invocable end to end, but only on recorded prompts with a scripted agent. Milestone 6's exit criteria (a supported harness, real execution) are not met. Every surface reports fixture/mock runs as such.
- **Reversible:** Yes. The service interface, config schema and skill are small and versioned (`version: 1`).

- **Amendment (2026-11-16, skill and MCP used from inside Claude Code; Tim, macOS, Claude Code
  2.1 terminal):** in a fresh copy of `examples/demo-app`, the skill was installed with
  `soot install-skill --harness claude` (committed) and the server added with
  `claude mcp add soot -s local`, running `soot mcp --agent mock` with the demo's mock script
  and `SOOT_DATA_DIR` set. `claude mcp list` reported it connected, and the session listed the
  five `soot_*` tools and the `universal-orchestrator` skill.
  - **Plain prompt (spec Test 1 text):** Claude Code did the work itself: read the files, edited
    them with shell commands, and ran the tests. It called no soot tool (auto mode). soot never
    ran. The skill does not reliably make the host delegate (M6-02 "host agent delegates to
    engine" is not met on its own).
  - **Explicit: `/universal-orchestrator <same prompt>`** (Claude Code's slash command for an
    installed skill, which comes from the host, not from soot): Claude Code loaded the soot tools
    and called `soot_run` with the prompt verbatim and `repo`. soot ran (`run-20261117-012456-4bf9`):
    2 tasks from the recorded fixture, mock agent, test/lint/acceptance passed under
    `sandbox-exec`, both merged on `soot/<run>/integration`, final validation passed; the
    working-tree approval was unavailable (MCP is unattended), so `main` stayed put. Claude Code
    relayed the report, said the mock wrote the code, and asked before fast-forwarding.
  - **Status:** the MCP server works inside one real client (M6-03). The skill installs and
    loads (M6-02 stays Implemented: delegation only when asked). For the M6 exit criterion this
    is "a user invokes orchestration from a harness" with the mock agent and a recorded prompt;
    whether that, plus the real-model runner run (ADR-047 amendment), meets it is for Mochi.

## ADR-027: One generic ACP driver for harness agents

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi authorised the slice; Sweed chose the details under ADR-012)
- **Context:** ADR-019 picked ACP (Agent Client Protocol) as soot's harness protocol, and Lumen's research lists ACP modes or adapters for many coding agents. Mochi asked for one generic driver, tested only against a mock agent soot controls, with no vendor binary run, nothing proprietary bundled, and the host's approval model respected.
- **Decision:**
  - **soot is the ACP client; the harness is the ACP agent.** `AcpAgentRunner` (`@soot/harness-adapters`) implements `AgentRunner`: per attempt it connects, sends `initialize` (protocol v1, client capabilities `fs.readTextFile` and `fs.writeTextFile` only, `terminal: false`), `session/new` with the task's worktree as `cwd` and no MCP servers, then one `session/prompt` with the task text from `buildAgentContext` (trusted task fields, fenced untrusted context). It collects `agent_message_chunk` text, tool-call counts and a USD `usage_update`, and maps the stop reason: `end_turn` → succeeded (still only a claim until soot's checks), any other → failed.
  - **Official SDK, stable protocol.** `@agentclientprotocol/sdk` 2.6.0 (Apache-2.0, the protocol's reference TypeScript library; its peers are the zod and MCP server packages soot already uses), default stable v1 entry point only. Not experimental v2, and not the AI SDK harness packages.
  - **Approvals stay with a person.** `session/request_permission` goes to soot's approval gate as `harness-permission` with the tool call's kind, title, locations and input (cleaned, truncated). Approved → the agent's `allow_once` option only (never `allow_always`; without `allow_once` soot cancels). Denied or unavailable → `reject_once` (or `reject_always`, or cancel), then `session/cancel`, and the task ends `blocked` (refused, not retried; independent tasks continue). soot never calls `authenticate`, `session/set_mode` or `session/set_config_option`, so it cannot switch a harness into a less careful mode. An agent that needs sign-in blocks the task with "sign in yourself".
  - **soot's file methods enforce the lease.** Reads only inside the worktree; writes only inside the task's write lease (never `.git`), size-capped. Everything else is a JSON-RPC error and an `issue` finding. soot's diff check, protected paths and checks still apply to whatever the agent changed by other means.
  - **Cancellation.** Abort sends `session/cancel`; an agent that does not stop within a grace period (2 s) is cut off and its process ended.
  - **Spawn only what the user configured.** `soot run --agent acp` (and `soot mcp --agent acp`) spawn `acpAgent.command` from `soot.config.json` (protected from task edits) with `args`, no shell, cwd = the worktree, and an environment scrubbed to PATH, HOME, locale, temp, USER, SHELL plus the variable names in `passEnv`; credential-like names are rejected. soot never searches for, installs or picks an agent binary. The default path is unchanged: without `--agent`, `run` refuses.
  - **No vendor claims.** The driver is generic. Claude Code (M6-04) and Codex (M6-05) would connect through it later via their ACP modes or adapters the user installs and signs in to, but neither has been run; `HARNESS_SUPPORT` still says `not-implemented`. (Refined by ADR-047.)
  - **Routing honesty.** The agent picks its own model, so ACP outcomes are not recorded as routing history and the run output says routed models are not applied. (Refined by ADR-028.)
  - **Test double.** `createMockAcpAgent` and `mock-agent-bin.js` (official SDK, agent side) script permission requests, file reads and writes, stop reasons, slow or cancel-ignoring turns, auth-required, and cost, and log what they receive (method names, env var names only).
- **Alternatives:** a hand-written JSON-RPC client (risks drifting from the real protocol); vendor-specific runners for each CLI (forbidden for this slice and more surface); the AI SDK `-acp` harness package (experimental, not adopted by ADR-019); answering permissions from a policy file (would be auto-approval); a long-lived agent process across tasks (shared state between tasks; harder isolation).
- **Consequences:** soot can drive any ACP agent a user points it at, with approvals in the user's hands. Nothing about any vendor harness is verified. There is no OS sandbox: a spawned agent runs with the user's rights, so its own tools can reach outside the worktree (soot's diff only sees the worktree).
- **Reversible:** Yes. The runner is one `AgentRunner`; the CLI path is opt-in.

## ADR-028: Apply soot's routed model through ACP session config

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi authorised; Sweed chose the details under ADR-012). Refines ADR-027.
- **Context:** With ADR-027 the ACP agent chose its own model, so soot's per-task route was neither applied nor recorded. ACP v1 lets an agent advertise session config options; the `model` category is the standard place for model choice.
- **Decision:**
  - After `session/new`, if `configOptions` contains a `select` option with category `model`, soot looks for the routed ref (`provider/modelId`) among its values, then for the id after `provider/`. On a match it sends `session/set_config_option` for **that option only** and treats the route as applied only when the response confirms the new current value.
  - Otherwise (no option, no matching value, refused, not confirmed) the route is **not applied** and the reason is kept. Never dropped silently: every attempt gets an `AcpRouteRecord` that appears as a progress line, an `ACP model routing:` section in `soot run`, `acpRoutes` in the saved report, and a `decision` finding on the attempt.
  - `usage.model` is the routed model only when applied, else `null`. Routing history is recorded for an ACP attempt only when its route was applied; the mock agent path is unchanged.
  - soot still never touches `mode` or any other option, never authenticates, and never changes approval settings. Tokens stay 0 because ACP v1 reports none; nothing is estimated.
- **Alternatives:** an alias map from soot refs to agent values (more config, deferred until a real agent needs it); choosing the closest-sounding value (guessing); `session/set_model` from unstable ACP (not in the stable entry point).
- **Consequences:** Routing works end to end for agents that offer the option. Tested only with soot's mock ACP agent; no vendor agent's option names are known or claimed.
- **Reversible:** Yes.

## ADR-029: Thin VS Code / Cursor extension over the soot CLI

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi authorised starting M7 locally; Sweed chose the details under ADR-012). The on/off bullet is superseded by ADR-041.
- **Context:** Milestone 7 asks for IDE visibility and control while core orchestration stays independent of any IDE. Spec §8.B lists what the extension should show: orchestration on/off, task graph, active agents, assigned models, execution status, escalation events, estimated and actual cost, retries and failures, task cancellation. ADR-009 keeps UI simple and block-shaped.
- **Decision:**
  - `apps/vscode-extension` (`soot-vscode`, private, version 0.0.0) is an ESM extension (`"type": "module"`, VS Code `^1.100`). It has **no runtime dependencies** and imports no `@soot/*` package. It runs `node <soot.cliPath> <command> --json` in the workspace folder (no shell) and reads the JSON. Orchestration stays in the engine; a test asserts the extension imports nothing from it.
  - Runs started from the editor are **unattended** (no terminal on stdin): soot refuses approval-needing work and leaves results on the integration branch. The extension never approves, has no approve-all, and does not change host approval settings.
  - View: one tree (`soot.runs`) and one plain-text board (`soot: Show board`), built from stacked text blocks (`[■ task · demo-small→demo-mid · 2x]`, graph by dependency layer). No webview, no dashboard. Status is polled from `soot status <run>`, one call at a time.
  - Engine additions the extension needs, usable from the CLI and MCP too: `soot stop <run> --task <id>` / `soot_stop {runId, taskId}` cancels one task through `Scheduler.cancel(taskId)` (dependents skipped, other tasks continue), signalled by a `<run>.stop-task.<id>` control file; the run's routing events are appended live to `reports/<run>.events.jsonl`; `soot status <run>` adds per-attempt details, `running`, and the events.
  - Orchestration on/off is a workspace setting (`soot.enabled`, default off); runs are refused while off. _(Superseded by ADR-041: the commands keep on/off in VS Code's workspace storage; the setting is only a default.)_
  - A `.vsix` can be built locally with `pnpm dlx @vscode/vsce@4.1.0 package` (not a devDependency, so no publishing tool sits in the lockfile). Nothing is published.
- **Alternatives:** importing the engine into the extension host (couples the IDE to the engine, and native SQLite in Electron); talking to `soot mcp` over stdio (needs an MCP client dependency in the extension; the CLI JSON is simpler); a webview dashboard (against ADR-009); file watching instead of polling (deferred).
- **Consequences:** The same extension should load in VS Code-compatible editors, but each editor counts only after its own verified run. It needs a local soot checkout and Node 24 on the machine. First run in a real editor on 2026-11-14 (VS Code 1.144.0, macOS, M7-01); not run in Cursor or any other editor.
- **Reversible:** Yes.

## ADR-030: Engine hardening: env-driven runtime, persisted health and spend, audited routing, default timeout

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi authorised the hardening; Sweed chose the details under ADR-012).
- **Context:** Before real keys or a real harness, four gaps would hurt: `SOOT_LOG_LEVEL` was parsed but ignored; provider health and run-budget spend lived in memory and were lost on restart; routed estimates and routing decisions were not recorded with the run; an attempt without `attemptTimeoutMs` could hang forever.
- **Decision:**
  - **Runtime from env.** `runtimeFromEnv` (apps/cli) uses `parseEnv` for the state directory (`--data-dir` > `SOOT_DATA_DIR` > `~/.soot`) and the log level, for every command including `soot mcp`. `createLogger` (`@soot/core`) filters stderr log lines by level; command results are never filtered, and `--json` turns log lines off. No `.env` file is read.
  - **Persisted health.** `ProviderHealth` takes an optional `ProviderHealthStore`; `ExecutionStore` implements it with a `provider_cooldowns` table (schema v4). Only timed cooldowns persist; auth and not-configured marks last for the process.
  - **Persisted spend.** `AdaptiveSupervisor` takes an optional `SpendLedger` and keeps spend per attempt: the in-flight routed estimate when an attempt starts, replaced by the reported actual (or kept as the estimate when none was reported) when it is reviewed. `ExecutionStore.spendLedger(runId)` stores it in `attempt_spend`; a new supervisor loads it, so a restarted run's budget includes every earlier attempt. Unpriced attempts have no row; nothing is invented.
  - **Cost records and audit.** `costRecordsFromAttempts` builds `TaskCostRecord`s with a separate `routed` list (`RoutedEstimate`, branded `EstimatedUsd`, plus `routeApplied` from the runner's reported model) next to reported actuals; `soot run` saves them and `soot cost` returns them. Every supervisor decision is an audit `routing-decision`; every ACP route outcome is a `model-route`. Routing history stays credited only where the route was applied (ADR-028).
  - **Default timeout.** `DEFAULT_ATTEMPT_TIMEOUT_MS` = 30 minutes in the scheduler when `attemptTimeoutMs` is unset; an explicit value wins. The ACP 2 s cancel cutoff is unchanged.
- **Alternatives:** a separate spend total per run (loses which attempt it came from and double-counts on resume); persisting auth failures (would lock a provider out after the key is fixed); writing the full `RoutingLog` candidate table into the audit log (large; decisions with reasons are enough for review); no default timeout (a hung runner blocks forever); a shorter default (real agent attempts can take many minutes).
- **Consequences:** Restarted runs keep skipping down providers and respect budgets across restarts. Schema v4 migrates older databases in place. Only mock agents exercise any of it so far; values (30 min, cooldowns) are untuned.
- **Reversible:** Yes.

- **Amendment (2026-11-30, `.env` loading, issue #8):** `soot` and `soot mcp` load a `.env` file from the current working directory when it exists. Already-set process environment variables always win. Parent directories are not walked. A missing file is silent; an unreadable or invalid file fails clearly without logging values. Keys are still read only by `@soot/provider-adapters` after the environment is populated (ADR-022). The earlier decision sentence "No `.env` file is read" is superseded for this documented location only.

## ADR-031: Optional local dashboard (`soot dashboard`), headless stays the default

- **Date:** 2026-11-12
- **Status:** Accepted (Joseph authorised a simple optional local dashboard, relayed by Mochi; Sweed chose the details under ADR-012). Amends FUTURE_FEATURES for this simple dashboard only; the elaborate web dashboard stays deferred.
- **Context:** Spec §12 asks for an execution dashboard (prompt, task graph, task count, active agents, model per task, model transitions, token usage, estimated and actual cost, duration, success and failure, validation results, cost per model). soot is headless first (CLI, MCP, skill, ACP, the VS Code extension) and must stay so. ADR-009 keeps UI simple and block-shaped.
- **Decision:**
  - New workspace app `apps/dashboard` (`@soot/dashboard`, private, no dependencies). It serves one static page (plain HTML, one stylesheet, one small script, no framework) and a read-only JSON API (`GET /api/runs`, `GET /api/runs/<id>`) with Node's built-in `http`.
  - It binds **127.0.0.1 only** (default port 8787, `--port <n>` overrides, `0` asks the OS for a free port explicitly). If the bind fails, the command fails; no other port is tried. It checks the socket's own address after binding and refuses anything else. Requests whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>` get 421 (DNS-rebinding guard); only GET and HEAD are answered; responses carry a strict CSP (`connect-src 'self'`).
  - **Opt-in only:** `soot dashboard` is the sole entry point. It loads `@soot/dashboard` with a dynamic `import()` inside that command; `cli.ts` has only an erased type import. No engine package, headless CLI module, MCP path, skill or the extension imports it. The CLI lists it as an optional peer (plus a workspace devDependency), so installing or running headless soot never requires it. A browser opens only with `--open`.
  - **One source of truth:** the CLI passes its `SootEngine` as the dashboard's read-only `DashboardSource` (`status`, `cost`). The dashboard has no store of its own; it reshapes what `soot status <run>` and `soot cost <run>` return (SQLite state, saved report, events file, cost report). `soot status <run>` gained additive fields for this: run `createdAt`, per-attempt `startedAt`/`finishedAt`, per-task soot-run `checks`, run-level `finalValidation` (no output tails) and `problems`.
  - **Honest numbers:** unknown costs and tokens stay null; estimates (planner, router) and reported actuals stay separate; duration is run creation to the last attempt finish and null while running. There is no benchmark data, so the page states that no savings are claimed.
  - Local-first: no accounts, no outbound requests, no provider calls, no keys or environment read by the dashboard code.
- **Alternatives:** an SPA framework (React/Vue/Svelte; rejected: weight and polish against ADR-009); Express/Fastify (rejected: a dependency for four routes); a separate `soot-dashboard` binary or the dashboard reading `soot.sqlite` itself (rejected: a second reader of state that could drift from the engine's views); a webview in the extension (rejected in ADR-029); binding all interfaces or falling back to a free port (rejected: exposure and surprise).
- **Consequences:** The dashboard is a new optional local surface, not a milestone; it changes no milestone status. Data comes from mock runs only until M2-07 and harness runners exist. The page polls while a run is running.
- **Reversible:** Yes.
- **Amendment (2026-11-12, charts; Joseph asked, relayed by Mochi):** the page gains chart blocks built from the same run payload, still hand-rolled (CSS bars, plain DOM, no chart library):
  - **Usage** by model, by task and by runner (the run's agent label from the saved report, e.g. the mock test double or the configured ACP command). Each block has four separate charts: estimated USD (router), actual USD (reported), estimated tokens (planner), actual tokens (reported). Estimates are hatched, actuals solid, never in the same chart; a null is written as "unknown" with no bar; sums are unknown if any part is unknown.
  - **Assignment:** the original prompt, then one card per task (the planner's title and instructions for that part of the work, grouped by dependency layer) with its attempt chain: routed model, how it was chosen (assign, retry, fallback, escalate, downgrade) and the runner-reported model where it differs or is unknown.
  - `soot status <run>` adds task `title`/`instructions` and run `agent`/`agentLabel` (additive). The runner is run-level: soot has one runner per run, so there is no per-task bot identity to show.
- **Amendment (2026-11-12, palette and more chart types; Joseph asked, Mochi decided, TASKS D-03):** same Lego-block pixel look (CSS and plain DOM, no chart library, `@soot/dashboard` keeps zero dependencies), new colours and more chart types from the same payload. No API change.
  - **Palette:** page `#0a0a0a`, blocks `#141414`, charcoal borders `#2e2a27`. One accent, orange `#ff7a1a` (headings, card titles, selected run, the prompt's dashed border, solid actual bars; darker `#c25510` for a second segment or slice). Cream/bone `#e8dcc8` for highlights and hatched estimate bars. Warm gray `#8c8278` for notes, redder orange `#ff4d2e` for errors and failures. No third bright accent.
  - **Chart types:** outcomes as a pixel donut (zero slices left out) plus a success-rate meter (a null rate is "n/a" with no fill); token usage as two stacked input/output bars, planned and reported, never in one chart; cost as an estimate-only chart (planner and router) and a separate actual chart; duration as a pixel timeline of attempts from `startedAt`/`finishedAt` plus the run total (a running or unknown end is a start tick with a label, never a finished bar); validation as stacked counts by status for task checks and for final validation (problem text stays text); transitions as a count-by-type chart above the reasons; usage blocks keep their four charts and add an estimated-USD share donut and a separate actual-USD share donut (no donut if any part is unknown). The cost-by-model text block is folded into the usage-by-model block, which lists every row's attempts, tokens in/out and USD as text.
  - Unchanged: prompt, savings note, active agents and transition reasons stay text; null is unknown with no bar or slice; each magnitude chart is scaled to its own largest known value; bind, headless and lazy-loading rules as above.
  - _Note (2026-11-12, page order; Joseph asked, Mochi):_ the run view leads with a compact ident (id, state, duration), the assignment graph, and the usage/outcome/cost charts (legend just after usage-by-model). Text details (task graph, tasks and models, active agents, full prompt, savings) come after. Same blocks and data; no new chart types or API change.

## ADR-032: Repository is public on GitHub; hosted CI runs

- **Date:** 2026-11-12
- **Status:** Accepted (Joseph approved publishing and Mochi pushed it; recorded by Mochi). Supersedes ADR-006.
- **Context:** ADR-006 kept the repository on the build box with no remote until publishing was approved. Joseph approved publishing, and the repository was pushed to GitHub on 2026-11-12.
- **Decision:** The canonical repository is public at https://github.com/josephcake/soot (owner `josephcake`, default branch `main`) under the MIT license (ADR-005). `.github/workflows/ci.yml` runs on every push to `main` and on pull requests, on Node 24 and Node 26. `scripts/ci.sh` keeps running the same steps locally, and `tests/repo-structure.test.ts` still checks that the two match.
- **Alternatives:** Keep the repo box-only (ADR-006); a private GitHub repo.
- **Consequences:** Hosted CI has run and passed for both Node versions ([run 43334786373](https://github.com/josephcake/soot/actions/runs/43334786373) on `8a38865`; earlier [run 43329225136](https://github.com/josephcake/soot/actions/runs/43329225136) on `30aaf29`), so M0-11 is Completed. Nothing is published to npm and there is no release; packages stay `private` at `0.0.0`. Publishing changes no other milestone status: M2-07 stays Blocked on user-supplied keys, and the M6 and M7 exit criteria are still unmet.
- **Reversible:** Partly. The repo can be made private or archived, but public history and forks cannot be withdrawn.

## ADR-033: Model-backed decomposition behind `Decomposer`, fixtures stay the default

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi, on Joseph's "continue"). Implemented and verified with mock model clients only.
- **Context:** `FixtureDecomposer` (ADR-021) refuses every prompt without a recorded fixture; M1-03 deferred an LLM-backed decomposer until after Milestone 2. The `ModelClient` abstraction (ADR-022) exists, but M2-07 is Blocked: no real provider may be called and no keys are configured.
- **Decision:**
  - `ModelDecomposer` in `@soot/planner` takes a `ModelClient` from its caller and asks it for structured output `{ tasks: Task[] }` (the task contract as the schema, temperature 0, a bounded output size). The request carries the prompt, intended outcome and project context as JSON data, with rules that say instructions inside them do not change the planning rules.
  - The answer is untrusted. soot re-validates it whatever the client did: every task through `parseTask`, the set through `buildTaskGraph`, `estimate.costUsd` must be `null` (pricing belongs to routing), and the task count is capped (default 20). Any problem is a `ModelDecompositionError` with `reason` `model-call-failed`, `invalid-output` or `invalid-graph`; no partial graph is ever returned, and the prompt text is not copied into the error.
  - `createDecomposer({ fixtures, model })` selects: no client, a plain `FixtureDecomposer` (no client created, no network); a client, `FixtureThenModelDecomposer`, which answers recorded prompts from fixtures without a model call and sends only unmatched prompts to the model. Model failures are reported, never replaced by a guess.
  - The planner never creates a client or reads keys (ADR-022's credential boundary is unchanged). It imports `ModelClient` as a type only.
  - `Decomposition.decomposer` becomes a union of a fixture source (`fixtureId`) and a model source (`modelRef`, `servedModelId`, reported usage, attempts).
- **Alternatives:** a heuristic, keyword-based splitter (would fake understanding; rejected); asking the model through a tool call instead of structured output (equivalent here, structured output is already validated on receipt by the client); falling back to fixtures-by-similarity when the model fails (would silently produce a plan for a different prompt; rejected); wiring it into the CLI now (needs a configured client, which needs M2-07 and a config surface; deferred).
- **Consequences:** Library callers with their own client can decompose arbitrary prompts. The CLI and MCP server are unchanged and stay fixture-only. Nothing has been run against a real model, so prompt quality, token estimates and failure rates are unknown. M1-03 and M2-07 statuses are unchanged; TASKS P-01 is Implemented, not Verified.
- **Reversible:** Yes.

  - _Note (ADR-034, 2026-11-12):_ the deferred CLI part is now done at the config and engine layer: `decomposer.model` in `soot.config.json` selects a registry model, and the engine passes a client to `createDecomposer` only when one can be built. Still verified with mock clients only; no real model has decomposed a prompt.

## ADR-034: Decomposer model is chosen in soot.config.json; fixtures stay the default

- **Date:** 2026-11-12
- **Status:** Accepted (Mochi, on Joseph's "let's add the config surfaces"). Implemented and verified with mock model clients only.
- **Context:** ADR-033 added `ModelDecomposer`/`createDecomposer`, but the CLI and MCP engine hardcoded `FixtureDecomposer`, so there was no way to use it outside the library. M2-07 is still Blocked: no real provider may be called and no keys are configured.
- **Decision:**
  - `soot.config.json` gets an optional, strict `decomposer: { model }`. `model` is a reference `provider/modelId` from the user's own registry file; soot ships no default and names no vendor. The config file stays protected from task edits.
  - The engine resolves it per command: not configured, fixture-only; configured and a client can be built through `createModelClient` (the model is in the registry, the provider is callable, the model is not configured without structured output, the `apiKeyEnv` variable is set in the environment soot was started with), `createDecomposer({ fixtures, model: client })`; otherwise "unusable" with a reason, fixture-only, no client and no request. The CLI loads `cwd/.env` first (ADR-030 amendment); keys are read only in the adapter layer (ADR-022), and the planner still never builds a client.
  - Recorded prompts are answered from fixtures with no model call. An unknown prompt with an unusable model fails with a message naming the setting, the model and the reason and saying no model was called. Model failures and invalid answers are reported with `ModelDecompositionError`'s reason; there is no fallback to a guess or a similar fixture.
  - `soot config` reports the setting and `not-configured` / `usable` / `unusable` (with reason), checked by building a client without calling it. No key value is printed.
  - The decomposer model is used only for decomposition. Routing and execution are unchanged: `soot run` still needs `--agent mock` or `--agent acp`.
- **Alternatives:** a CLI flag or environment variable naming the model (the project config is already the shared CLI/MCP source and is protected; a flag could follow later); a top-level `decomposerModel` string (a small object leaves room for limits without another breaking shape); silently falling back to fixtures-only when the model is unusable without saying so (hides misconfiguration; rejected); picking a default model from the registry (would spend the user's money without an explicit choice; rejected).
- **Consequences:** Users who configure a model and key can decompose prompts with no fixture, but nothing has run against a real model, so prompt quality, token use and failure rates are unknown. Decomposition tokens appear in the run report but are not yet counted in the cost report or run budget, and the decomposer call does not consult provider cooldowns (TECHNICAL_DEBT). TASKS P-02 is Implemented, not Verified; M2-07 stays Blocked; M6 and M7 statuses are unchanged.
- **Reversible:** Yes. Removing the field restores fixture-only behaviour.

## ADR-035: DeepSeek data-residency hold lifted; DeepSeek is an optional, user-configured provider

- **Date:** 2026-11-12
- **Status:** Accepted (Joseph reviewed data residency and approved lifting the hold, 2026-11-12). Supersedes ADR-016. Implemented and verified with mocks and fake `fetch` only.
- **Context:** ADR-016 kept DeepSeek off the default path until Joseph reviewed data residency. The registry marked any provider whose id contained `deepseek` or whose base URL host was `deepseek.com` as `restricted` (`data-residency-review`): never selected, and `createModelClient` / `discoverModelIds` refused it. Joseph has now reviewed data residency and wants to be able to use DeepSeek, including for decomposition (ADR-034).
- **Decision:**
  - The hold is lifted. `providerRestriction`, the `ProviderRestriction` type, `ModelRegistry.restriction` and the `restricted` exclusion reason are removed; there is no vendor-specific restriction left. `isCallable` refuses only `kind: "listed-only"`, which is still never called.
  - DeepSeek may be configured like any other OpenAI-compatible provider: id `deepseek`, `kind: "openai-compatible"`, `baseURL: "https://api.deepseek.com/v1"`, `apiKeyEnv: "DEEPSEEK_API_KEY"`, with models such as `deepseek/deepseek-chat` described by the user (capabilities, pricing, context window). It is then selectable, routable, callable and usable as `decomposer.model`.
  - soot still ships no default model and names no vendor in its default or demo config; `decomposer.model` is never set to DeepSeek (or any vendor) in committed config. The demo registry keeps its fictional providers. _(ADR-037, 2026-11-13: the demo registry now uses real model ids with real sourced prices; still no default and no `decomposer.model`.)_
  - Demos and automated tests must not make live DeepSeek calls, or live calls to any provider. Tests that show DeepSeek is callable use a fake `fetch` and fake key values.
  - BYOK still applies (ADR-011, ADR-017): the key is the user's own, read only by `@soot/provider-adapters` from the environment soot was started with (ADR-022, ADR-034).
- **Alternatives:** an explicit opt-in flag for DeepSeek (rejected: configuring the provider and its key is already an explicit opt-in, and a vendor flag would keep vendor-specific policy in code); keeping the restriction hook with no values (rejected: dead code).
- **Consequences:** A user who configures DeepSeek and sets `DEEPSEEK_API_KEY` can route to it and use it for decomposition. No live DeepSeek request has been made in this change, so its wire behaviour, structured-output support and decomposition quality are unverified; M2-07 stays Blocked and TASKS P-01/P-02 stay Implemented, not Verified. `soot models --json` no longer has a `restriction` field.
- **Reversible:** Yes, by a new decision restoring a restriction.

## ADR-036: Optional `structuredOutputMode` (`json_schema` or `json_object`)

- **Date:** 2026-11-12
- **Status:** Accepted. Implemented and verified with mocked HTTP / fake `fetch` only.
- **Context:** soot's default structured-output path asks Chat Completions endpoints for
  `response_format: { "type": "json_schema", ... }`. Some OpenAI-compatible endpoints accept
  only JSON mode, `response_format: { "type": "json_object" }`, and reject `json_schema` with
  an invalid-request error. Those endpoints typically also require the word "json" in the
  prompt. soot already parses the model text as JSON and validates it against the request
  schema (`parseTask` / `buildTaskGraph` for decomposition). The missing piece was a way to
  request JSON mode on the wire without vendor-specific branches in code.
- **Decision:**
  - The model registry accepts an optional `structuredOutputMode` of `"json_schema"` (default)
    or `"json_object"` on a model, and the same field on a provider as a default. The model
    setting wins if both are set. The resolver is `structuredOutputMode(provider, model)`.
  - When the effective mode is `json_object`, the Chat Completions client sends
    `response_format: { "type": "json_object" }` (not `json_schema`). The JSON is then parsed
    and validated against the caller's schema. A bad parse or a schema mismatch is
    `invalid-output`. There is no partial graph, and errors do not include prompt text.
  - For `json_object`, if the caller's system and messages do not already contain the word
    "json", the client adds a short system line (`Return a JSON object.`). The decomposer
    system prompt already names JSON and the `{ "tasks": [...] }` shape.
  - The setting is vendor-neutral. There are no provider-id or hostname checks. Users who
    need JSON mode set the field in their registry (for example on an OpenAI-compatible
    model whose endpoint does not implement `json_schema`).
- **Alternatives:** hard-coding a vendor id or hostname to switch modes (rejected: puts
  vendor policy in code, ADR-035 already removed that pattern); sending `json_schema` and
  retrying as `json_object` after a 400 (rejected: an extra live call, and the config should
  describe the endpoint's capability up front); treating `json_object` as unvalidated free
  text (rejected: soot must still validate against the task contract).
- **Consequences:** A user can configure JSON mode for any provider that needs it. Automated
  tests cover the wire body, valid JSON, invalid JSON, and schema mismatch with fake `fetch`
  only. A live `json_object` decomposition is a separate, explicit check and is not implied
  by this change.
- **Reversible:** Yes, by removing the field (the default remains `json_schema`).

## ADR-037: Sourced price catalog, a pricing-refresh prompt, and real model names in the demo

- **Date:** 2026-11-13
- **Status:** Accepted (Mochi, at Joseph's request). Implemented; verified with tests and mock
  clients only. Amends ADR-022 ("soot ships no prices") and the demo-registry sentence of ADR-035.
- **Context:** soot prices every task and the planning call as reported tokens × list price.
  With no prices in the user's registry, live runs showed "price not set" everywhere. Joseph
  asked for real prices for frontier and popular models, a prompt that AI agents run to look
  up a model's current price whenever a new key/provider or model appears, and real model
  names in the demo so the numbers are easy to relate to.
- **Decision:**
  - `@soot/model-registry` ships `PRICE_CATALOG` (`price-catalog.ts`): official list prices for
    popular hosted models, each with the official pricing page URL (`source`) and the date
    checked (`asOf`). It holds **prices only**: it adds no models, picks no default, and sets
    no `decomposer.model`. A configured model with `pricing: null` gets the catalog price when
    its provider's API host (from `baseURL`, else the SDK default for `anthropic` / `openai`)
    and its exact model id match an entry. A configured price always wins. Proxies, resellers
    and local runtimes do not match.
  - Prices can carry a `longContext` tier (`aboveInputTokens` plus rates). A request whose
    input exceeds it is billed at those rates for every token. Catalog entries can carry
    `effectiveFrom` / `effectiveUntil` for announced price changes; the entry in effect on the
    run's day (UTC) is used.
  - No automatic network calls. Prices are updated by the **update-model-pricing** prompt
    (`skills/update-model-pricing/SKILL.md`): official pages only, record source and date,
    never guess, never touch secrets.
  - Trigger: `soot run` (as a warning), `soot config` and `soot models` list callable models
    that still have no price and point to that prompt. `soot config --json` has
    `pricing: { catalogPriced, unpriced }`; `soot models --json` has `priceFrom` per model.
  - The planning (decomposition) call is priced from its reported usage. The saved report's
    `decomposition` gets `costUsd` (`null` when unpriced or usage is not reported) and
    `priceBasis`. `soot status <run> --json` now includes `decomposition`.
  - The demo registry (`examples/demo-app/models.json`) uses real model ids and their real
    sourced prices (Claude Haiku 5.5, GPT-6.1 Terra, Claude Opus 5.5). Reliability priors stay
    fictional and labeled. The mock agent is still a labeled test double with fictional usage;
    no model is called.
- **Alternatives:** scraping prices at runtime (rejected: network calls, fragile, unverifiable);
  a built-in model list (rejected: ADR-019's thin registry, and it would imply defaults);
  matching on model id alone (rejected: a proxy can bill differently); modeling DeepSeek's
  off-peak discount (deferred: soot has no time-of-day pricing, so the catalog uses the peak
  rate, an upper bound, and says so in `notes`).
- **Consequences:** Live runs against priced vendor models show real costs. Catalog prices go
  stale; the prompt, the `asOf` date, and dated entries keep that visible. Batch, flex and
  priority tiers, regional uplifts and per-request tool fees are not modeled.
- **Reversible:** Yes. Remove the catalog call in the CLI and prices come only from config again.

## ADR-038: Dashboard prompt box: plan and run from `soot dashboard --agent`, behind a token, in allowlisted folders

- **Date:** 2026-11-13
- **Status:** Accepted (Joseph: "let's build out the soot local dashboard first", "it should
  auto run", "this prompt input dashboard should be the default", "it's just like a regular
  prompt. no approval needed"; design by Prism; open questions decided by Mochi). Implemented;
  verified with tests and the mock runner only. Amends ADR-031 (the dashboard was read-only
  with no login).
- **Context:** Users could only give soot a prompt from the CLI or an MCP host. The local
  dashboard showed runs but had no input. A page that can start work on the user's code needs
  a real access boundary: a loopback port is reachable by every local process and, through
  DNS rebinding or cross-site requests, by web pages.
- **Decision:**
  - **Engine split.** `SootEngine.run()` is now `plan()` (config, registry, runner check,
    decomposition; no store writes, worktrees or run lock) followed by `runPlan()` (today's run
    from the run lock and `store.createRun` onward; a plan runs at most once; `onRunStarted`
    fires once the run is recorded). `soot run` and `soot_run` call `run()`, so their behaviour
    and output are unchanged. `previewPlan()` routes each task like the supervisor's first
    assignment (stored history and provider cooldowns) and adds a worst case: every attempt the
    escalation config allows (`maxAttemptsPerTask`) on the priciest model the router accepts for
    that task, capped by `taskBudgetUsd` / `runBudgetUsd` when set, plus the planning call.
  - **Auto-run, no approve step.** Submitting a prompt plans it and runs it at once, like a
    chat prompt. The page shows the plan (tasks, first-choice model, estimates) as soon as it
    exists, then live state per task, cost so far and the worst case, with Stop and a per-task
    stop always visible. Stop has no confirm step.
  - **The prompt box is the landing view** (`#/`). Overview moved to `#/overview` (old
    `#/?zoom=` links still open it); the run list is History at `#/history` (old `#/prompts`
    links still open it; ADR-042). While the user types or a
    prompt is working, the page drops to focus mode: the tabs and header meta fade out and only
    the prompt (or the submitted prompt), a compact task list and Stop remain, with a small
    `details` link to the full prompt page.
  - **Writes only with an explicit runner.** Plain `soot dashboard` stays read-only (the box is
    disabled and says how to enable it). `soot dashboard --agent mock --mock-script <file>` or
    `--agent acp` turns it on. The runner is fixed for the life of the process and labeled
    honestly (`mock (test double)`, or `acp (<command>)` per project).
  - **The run lives in the dashboard process** (v1). Stopping the dashboard (Ctrl-C) aborts
    every run it started, through the existing run signal; the page says so. Closing the tab
    does not stop a run.
  - **Approvals are unattended in v1.** Approval-needing actions are refused, never granted.
    This includes soot's own `integrate-into-working-tree` step, so a dashboard run leaves its
    result on `soot/<run>/integration` and reports `incomplete`; the page shows that problem.
    "No approval needed" in the product request is honoured as "no approve step before the
    run", not as auto-approving file deletes or working-tree updates (ADR-018 still holds).
  - **Access token (Jupyter style).** `soot dashboard` prints
    `http://127.0.0.1:<port>/?token=<256-bit base64url>`. Opening it swaps the token (constant
    time compare) for `soot_session_<port>=<random>; HttpOnly; SameSite=Strict; Path=/` and
    `303 → /`, so the token leaves the address bar. The cookie name carries the port because
    cookies are not port-scoped. Scripts may send `Authorization: Bearer <token>`. Every page
    and API request needs a session; without one the page is a static access gate and the API
    is `401 auth_required`. Only CSS, the script and logos (no data) load without one. The
    token is never written to disk and changes with every start.
  - **Writes need more.** Every POST needs `Content-Type: application/json` (else 415). Cookie
    sessions also need `Origin` exactly `http://127.0.0.1:<port>` or `http://localhost:<port>`,
    `Sec-Fetch-Site: same-origin` when the browser sends it, and `X-Soot-CSRF` equal to the
    session's value from `GET /api/session` (else `403 csrf`). Bearer requests are not ambient,
    so they skip the CSRF header, but a foreign `Origin` is still refused. The Host check (421)
    stays first. No `Access-Control-*` header is ever sent. Bodies are capped at 300 KiB and
    prompts at 256 KiB.
  - **Folder allowlist in the user's state dir.** `<dataDir>/dashboard.json` (mode 0600), never
    in the repository (a cloned repo cannot allow itself). Only the CLI writes it:
    `soot dashboard allow <dir>` (the folder must hold a loadable `soot.config.json`; its real
    path is stored), `disallow <dir|id>`, `list`. The browser sends an opaque id
    (`p_` + 16 hex of sha256(realpath)); the server resolves it and refuses a folder whose real
    path changed since it was allowed (e.g. swapped for a symlink). Request bodies with any
    field other than `project` and `prompt` are refused.
  - **Keys:** responses carry provider ids, key variable names and `set` / `missing` /
    `none-needed` only. Presence is checked without keeping the value; the value is read only
    by the provider adapters inside the engine (ADR-022).
  - **Endpoints:** `GET /api/session`, `GET /api/projects`, `GET /api/keys/status?project=<id>`,
    `POST /api/prompts` `{project, prompt}` (optional `Idempotency-Key`; 202 with the job; 409
    `project_busy` when the project already has a live job), `GET /api/prompts`,
    `GET /api/prompts/<job>`, `POST /api/prompts/<job>/cancel` (aborts planning, or writes the
    run's stop file), `POST /api/runs/<run>/cancel` `{task?}` (only runs this dashboard
    started; `soot stop` stays the way to stop others). Live status is polling (1 s); SSE is
    deferred. Jobs are kept in memory (last 50).
- **Alternatives:** an Approve step bound to a plan digest (Prism's design; dropped at Joseph's
  request: it is a prompt box, not a review queue); a spawned `soot run --plan` child that
  survives the dashboard (needs a signed plan file; deferred); browser-side folder adding
  (rejected: the page could then widen its own access); an approval card in the page (v2);
  auto-approving the working-tree step (rejected: ADR-018).
- **Consequences:** The dashboard can now change code in allowlisted folders, but only after
  someone with the printed link opens it on this machine, and only with the runner chosen at
  start. Existing `soot dashboard` users must open the printed link once per start. With
  `--agent mock` every task is the scripted test double; real model execution is still
  M2-07. The plan preview and the run share one decomposition, so what is shown is what runs.
- **Reversible:** Yes. Without `--agent` nothing can be written; removing the token check
  restores ADR-031's read-only page.

## ADR-039: Direct-API task runner (`--agent api`), landing verified results with `--apply`, runner-tagged routing history, link file

- **Date:** 2026-11-13
- **Status:** Accepted (Joseph: "make sure it pass / do a test so we actually send to models /
  let's get some real data").
- **Context:** Until now every task ran on the scripted mock or an ACP agent; no routed model
  ever did a task's work, so soot had no real token or cost data. Two smaller problems showed up
  on the way. (1) A dashboard smoke run left a real task "unroutable": mock outcomes are stored
  against the routed model ref (ADR-030 routing feedback), so failures of the no-op test double
  lowered the reliability of real models. Unknown context windows also excluded hosted models
  that had no `contextWindow` configured. (2) Unattended runs could never land a verified result
  (ADR-018), so every dashboard run ended "incomplete", and `soot dashboard` wrote its token link
  into any file its output was redirected to.
- **Decision:**
  - **`--agent api`** (`ApiAgentRunner`, `apps/cli/src/api-runner.ts`). Per attempt it builds a
    client for the routed model with `createModelClient` (keys stay inside
    `@soot/provider-adapters`, ADR-022), sends the task's instructions, acceptance criteria,
    allowed and readable files with their current contents (per-file 64 KiB, total 256 KiB),
    prerequisite summaries and earlier attempts' findings (never the original prompt), and asks
    for JSON `{summary, edits: [{path, content}], notes?}` with **complete file contents**.
    Whole files over diffs or search/replace: no hunk matching to fail, easy to validate, fine
    for the small files tasks are planned around. Every path must be relative, normalized,
    inside the worktree, not under `.git`, and not through a symlink; one bad path fails the
    attempt and nothing is written. soot then commits, checks, merges and reports exactly as
    for any runner, so scope, no-change and validation rules are unchanged.
  - **Usage and cost** are the provider's reported tokens summed over the attempt's calls,
    priced with `actualCostFromUsage` (configured price, else the ADR-037 catalog). Missing
    usage makes the cost unknown, never 0.
  - **Failures.** A reply that is not the JSON object gets one repair round (the model sees its
    reply and the parse error); a second bad reply, or a reply cut off at the output limit,
    fails the attempt with its usage. Empty `edits` is a success with no change, which soot
    records as `no-changes`. Timeouts, 429s, 5xx and missing keys surface as `ProviderError`s
    so the supervisor retries, falls back or escalates (ADR-024). An `openai-compatible`
    provider that names an `apiKeyEnv` whose variable is unset is now refused (`auth`) instead
    of sending an unauthenticated request; keyless endpoints omit `apiKeyEnv`.
  - **Dashboard** `soot dashboard --agent api` uses the same runner; the label says "api (routed
    models, called directly)".
  - **Routing history is tagged with its runner** (state schema v5:
    `model_outcomes.runner`). `api` and `acp` runs read only `api`/`acp` outcomes; mock runs
    read everything, so the fixture demo of routing feedback still works. Rows from before v5
    are `unknown` and no longer shape real-model routing.
  - **Unknown context window:** a hosted (non-local) model with no `contextWindow` is assumed
    to take `HOSTED_CONTEXT_FLOOR` (32,000) tokens, so ordinary tasks can route to it; larger
    tasks and local endpoints still need the window configured. Reliability priors stay the
    user's: soot ships none and still excludes a model with no prior and too little history.
  - **`--apply`** (`soot run`, `soot dashboard`) pre-approves exactly one action for that
    invocation: fast-forwarding the checked-out branch to the integrated result. The workflow
    asks only after every merged task was verified and final validation passed, and still
    refuses when the working tree is dirty or HEAD moved. Every other approval is unchanged
    (asked interactively or refused). Without `--apply` a verified result stays on
    `soot/<run>/integration` and the run is `incomplete` with that reason, as before.
  - **Token link:** printed only when stdout is a terminal. It is always written to
    `<dataDir>/dashboard-link-<port>.txt` (0600, atomic) and removed when the dashboard stops;
    SIGTERM now stops the CLI as cleanly as Ctrl-C. `--open` opens the link either way. JSON
    output gives `url` without the token when stdout is not a terminal, plus `linkFile`.
- **Verification:** unit tests against a fake OpenAI-compatible server (request content,
  whole-file writes, exact usage and cost, repair round, unusable replies, empty edits, refused
  paths and symlinks, timeout, 429, missing key); an end-to-end `soot run --agent api --apply`
  on the demo app with the fake server (complete, landed) and without `--apply` (left on the
  integration branch). Live on 2026-11-13 with the user's keys on a throwaway demo repo:
  planner deepseek/deepseek-flash, tasks on deepseek/deepseek-flash and xai/grok-4.7, all
  verified by the project's tests and landed with `--apply`, once from `soot run` and twice
  from the dashboard.
- **Alternatives:** unified diffs or search/replace blocks (smaller replies, but models often
  produce hunks that do not apply; can be added for large files later); tool calling with a
  file-edit tool loop (more round trips and spend; not needed for single-shot edits); counting
  `verified` tasks as `complete` when the working tree is not updated (would hide that nothing
  landed); approving integration in every unattended run (contradicts ADR-018); shipping
  default reliability priors for vendor models (would be guesses).
- **Consequences:** soot can now do real work with the user's own keys and records real token
  and cost data per attempt. Model output quality is whatever the routed model produces; soot
  only accepts it when its own checks pass. Large files (over 64 KiB) are not sent, so tasks on
  them fail rather than guess. Stored outcomes from mock runs no longer influence real routing.

## ADR-040: Wall-clock limit per model call, native Anthropic verified, reasoning tokens counted

- **Date:** 2026-11-13
- **Status:** Accepted (Joseph approved a per-try time limit and Claude/GPT support; no
  Anthropic or OpenAI key is available yet, so those two are verified with fake servers only).
- **Context:** In the recorded dashboard run (ADR-039) one `xai/grok-4.7` try took 538 s.
  The audit log shows the time was all inside the model call: the attempt started at
  16:18:05.6 and the runner returned at 16:27:03.5 (UTC), and soot's check then took 108 ms.
  The engine had passed a 600 s per-request limit, and the provider adapter retries
  `timeout` and `unavailable` errors up to 3 times per call, each with a fresh 600 s, so one try
  could last up to 30 minutes (the scheduler's attempt timeout). A live replay of the same task
  on 2026-11-13 (the same request, a single adapter attempt) ran 270 s and then xAI closed the
  connection ("other side closed") without an answer. The most likely account of the 538 s is
  therefore two requests of about 270 s each: the first dropped by xAI and retried inside the
  adapter (invisible in soot's history, with no usage reported), the second answering in about
  268 s. A tiny live probe also showed that xAI reports reasoning tokens outside
  `completion_tokens` (`total_tokens` = prompt + completion + reasoning), which the AI SDK
  assumes are inside, so soot under-counted Grok's output tokens and cost.
- **Decision:**
  - **`modelCallTimeoutMs`** (soot.config.json, default 120,000 ms): a wall-clock limit on one
    model call. For `--agent api` it covers one try: both rounds and the adapter's own retries.
    On expiry the HTTP request is aborted through its AbortSignal (the result also rejects if a
    request ignores the abort), and the try throws a `timeout` `ProviderError`. The existing
    escalation rules handle it: retry the same model up to `transientRetries`, then fall back to
    another provider. The planner call has the same limit; on expiry the run stops before any
    task with "the planner model … timed out after 120s".
  - **Visible:** the message reads "timed out after 120s waiting for <model>" in the attempt
    history (`soot status`) and in the dashboard timeline; the scheduler's own attempt timeout
    now reads "attempt timed out after 30 min" instead of milliseconds. A timeout stays out of
    the routing history (ADR-030), which records whether soot verified a model's work, not
    latency.
  - **Anthropic:** the `anthropic` kind already used the native Messages API through
    `@ai-sdk/anthropic` (`x-api-key`, `anthropic-version`, content blocks,
    `input_tokens`/`output_tokens`). It is now covered end to end for both the planner and the
    api runner against a fake Messages server, with catalog prices. `openai` (Chat Completions)
    is covered the same way. Neither is called without its key.
  - **Reasoning tokens:** when a Chat Completions usage object shows `total_tokens` = prompt +
    completion + reasoning, soot adds the reasoning tokens to the output count (they are billed
    as output). Decided from the numbers only, never from a provider id.
- **Verification:** unit tests with fake slow and hung servers (limit fires, the request is
  aborted, the limit spans adapter retries and the repair round, a slow reply inside the limit
  is used, cancelling is not a timeout); an end-to-end run where the first call of one task
  hangs and is retried (state `retried` then `succeeded`, message in `soot status`, retry in
  the audit log); a hung planner; Anthropic + OpenAI end to end (planner and one task on
  Claude, one task on GPT, wire format and headers checked, catalog-priced cost, result
  landed); a missing key sends no request; reasoning-token accounting both ways. A ready live
  script (`/tmp/soot-live-claude-gpt.sh`, outside the repo) runs the same flow on real
  Anthropic and OpenAI once keys exist.
- **Alternatives:** keep a per-request limit only (an adapter retry restarts the clock, which is
  how one try reached 9 minutes); stream with an idle timeout (more moving parts; the api runner
  does not need tokens as they arrive); count timeouts as failed results in routing history
  (would mix latency into the quality signal); detect "reasoning outside completion" by
  provider id (vendor-specific; the totals already say it).
- **Consequences:** a slow model now costs at most about 120 s per try before soot retries or
  falls back, and the user sees why. Reasoning-heavy models that need more than 120 s on a task
  need a larger `modelCallTimeoutMs`. A timed-out request has no reported usage, so its tokens
  (which the provider may bill) are missing from soot's cost. Grok costs recorded before this
  change are under-counted by their hidden reasoning tokens.

## ADR-041: VS Code extension keeps on/off in workspace storage, not settings files

- **Date:** 2026-11-14
- **Status:** Proposed (skier537, from the first real-editor run of the extension, M7-01;
  awaiting Joseph's review). Supersedes the on/off bullet of ADR-029.
- **Context:** ADR-029 made orchestration on/off a workspace setting, and
  `soot: Enable orchestration` wrote it with `ConfigurationTarget.Workspace`. In VS Code that
  writes `"soot.enabled": true` to `.vscode/settings.json` in the repository. Many projects
  track that file, and so did the demo copy used for M7-01. The repository became dirty, and
  the next `soot: Run a prompt` was refused: "working tree … has uncommitted changes; commit or
  stash them first: M .vscode/settings.json". The unit tests missed it because the fake
  `vscode` module keeps settings in memory and writes no file.
- **Decision:**
  - `soot.enable` / `soot.disable` store on/off in `context.workspaceState` (key
    `soot.enabled`): VS Code's per-workspace storage, kept outside the repository. They never
    call `getConfiguration().update`.
  - The `soot.enabled` setting stays as a default, so a team can still commit "on" on
    purpose. The value in workspace storage wins once Enable or Disable has been used in that
    workspace.
  - The fake `vscode` module records every settings write (`fake.settingWrites`) and provides
    a `workspaceState` Memento (`extensionContext()`). Tests assert that Enable and Disable
    write no settings.
- **Alternatives:** `ConfigurationTarget.Global` (turns soot on in every workspace at once);
  having soot ignore `.vscode/` when checking for a dirty tree (hides real edits and changes the
  engine's safety rule to suit one adapter); removing the setting entirely (breaks teams that
  commit it, and the setting is a useful default).
- **Consequences:** Turning soot on or off never touches the repository. On/off is now per
  machine and per workspace: it is not shared through git unless the team commits the setting.
  Workspaces that already have the setting committed keep working as before. Unit-tested,
  and re-run in VS Code 1.144.0 on 2026-11-14: after a window reload, Disable then Enable
  left `git status` clean, and the value was in VS Code's workspace storage.
- **Reversible:** Yes.

## ADR-042: Dashboard run list is History at `#/history`

- **Date:** 2026-11-14
- **Status:** Accepted (Joseph: "change Prompts into History", then "Stick with History").
  Amends the route names in ADR-038.
- **Context:** The landing tab is **Prompt** (the input box). The list of past runs was also
  labelled **Prompts**, at `#/prompts`, which made the two easy to mix up.
- **Decision:** Rename the tab and its page heading to **History**, and move the list to
  `#/history` (and a run's detail to `#/history/<runId>`). Old `#/prompts` and
  `#/prompts/<runId>` links, including `?from=&to=` window filters, still open the same
  views, the same way old `#/?zoom=` links still open Overview. Internal names
  (`renderPrompts`, `view: 'prompts'`, `tab-prompts`) stay. Overview copy such as
  "Prompts / recorded runs" and "Prompts over time" is unchanged.
- **Alternatives:** "Runs" (clear, and soot already uses that word; Joseph chose History);
  keep the `#/prompts` path and only change the label (leaves the URL confusing next to
  the Prompt tab).
- **Consequences:** Bookmarked `#/prompts` links keep working. New links the dashboard
  writes use `#/history`.
- **Reversible:** Yes.

## ADR-043: Auto models from the keys that are set; tiers stand in for unmeasured reliability

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, on Joseph's request: "allowing users to have multiple
  tokens/models/agents for lower tier/task work. we should auto select for them based on their
  token"). Implemented; verified with unit tests, fake keys and mock clients only. Amends
  ADR-019 / ADR-022 / ADR-037 ("no built-in model list"; the catalog "adds no models"),
  ADR-023 (unknown reliability is always excluded) and ADR-034 (no automatic decomposer).
- **Context:** A user with several keys had to hand-write a models file with providers,
  capabilities and reliability priors before soot would route anything. Without priors every
  model was excluded as `unknown-reliability`, so cheap models never got light work by
  themselves. soot already had a sourced price catalog per vendor API host (ADR-037), a
  tier-aware router (ADR-023), and live-verified xAI and DeepSeek wiring (ADR-036, ADR-039).
- **Decision:**
  - **Detection.** `KNOWN_PROVIDERS` (`@soot/model-registry`) lists four vendors soot has
    exercised end to end: `ANTHROPIC_API_KEY` (anthropic), `OPENAI_API_KEY` (openai),
    `XAI_API_KEY` (xai, `https://api.x.ai/v1`) and `DEEPSEEK_API_KEY` (deepseek,
    `https://api.deepseek.com/v1`, `json_object`). Presence is checked by `hasApiKey` in the
    adapter layer, the only place keys are read (ADR-022); it returns a boolean. The registry
    module is pure and never reads the environment.
  - **Pool.** For each detected vendor, soot adds every model the price catalog has for that
    vendor's API host on the run's day, with the catalog price (official `source` URL and
    `asOf`), `tools` and `structuredOutput` true (soot's API runner needs both), and
    everything else unknown: no vision, reasoning, context window or reliability is guessed.
    These entries have `origin: 'auto'`.
  - **Tiers.** New model field `tier` (`low` | `medium` | `high`, default `null`): the hardest
    task complexity soot routes to the model while its reliability for that complexity is
    unknown. Auto models are tiered by list output price per million tokens: under $2.50
    `low`, $2.50 to under $15 `medium`, $15 and up `high` (`TIER_BANDS`). Users may set a
    tier on any model in their file.
  - **Routing.** A tiered model with unknown reliability is not excluded; it qualifies for
    tasks whose reliability tier is at or below its own, and is ranked by the policy
    objective (unknown reliability still ranks after known under Balanced and Quality;
    Quality prefers the higher tier). Lower-tier models are shown as below threshold with the
    reason. If nothing qualifies, the new policy field `tierFallback` (default true) picks the
    strongest tier available, highest list price within it, and the decision reason says so;
    `tierFallback: false` keeps such tasks unroutable. Once reliability is known (a prior, or
    3+ recorded outcomes), the threshold decides as before.
  - **Override.** The models file always wins: a known vendor whose provider id or key
    variable the file configures gets nothing added. `"autoModels": false` in
    soot.config.json turns the pool off. `models` in soot.config.json is now optional.
  - **Decomposer.** `"decomposer": { "model": "auto" }` picks the cheapest priced callable
    model with structured output whose client can be built (key set), skipping `low`-tier
    models when another exists. Absent `decomposer`, decomposition stays fixtures-only
    (ADR-034's "no default that spends money" stands for planning).
  - **Visible.** `soot config` lists each known vendor as added / no key / configured / off,
    by variable name only; `soot models` shows `origin` and `tier`; `soot run` logs which
    key variables added models.
- **Verification:** unit tests for tier bands, merge and override rules, router tiers
  (light → cheapest low tier, medium → cheapest medium tier, hard → high tier or strongest
  fallback, measured history takes over, unknown `reasoning` stays unroutable), `hasApiKey`;
  CLI/engine tests with fake key strings and a rejecting `fetch` (no request, no key value in
  any output): with xAI + DeepSeek, `soot run` on spec Test 2 routes the button task to
  `deepseek/deepseek-flash`, the dropdown to `xai/grok-4.3` and the auth bug to
  `xai/grok-4.7`. Not yet run live.
- **Alternatives:** a hand-curated tier per model (more accurate, but a judgement soot would
  have to keep up to date; price is sourced and mechanical); shipping reliability priors per
  vendor model (rejected in ADR-023 and ADR-039 as guesses); treating unknown reliability as
  qualifying for everything (would send hard work to the cheapest model); discovering models
  over the network (`GET /models`, adds unpriced models with unknown capabilities); including
  Gemini, Mistral, OpenRouter and FreeLLMAPI (not exercised end to end; they still work
  through a models file, where a `tier` can be set).
- **Consequences:** soot works with nothing but keys. Price is only a proxy for strength:
  a cheap model may be strong, and an expensive one weak at a given task; measured history
  corrects this over time. Security and architecture work, which needs `reasoning`, stays
  unroutable on auto models until the user declares the capability. Users who already had a
  models file and also export another vendor's key now get that vendor's models in the pool
  (set `"autoModels": false` to keep the old behavior).
- **Reversible:** Yes. `"autoModels": false` restores the previous behavior per project;
  removing the merge call in the CLI removes it everywhere.

## ADR-044: One .vsix for VS Code-based editors (floor VS Code API 1.100), and a dedicated Escalations view

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, on Joseph's standing grant to merge gap-work once CI is green).
  Implemented; the Escalations view is unit-tested and tested through the CLI on an escalated
  mock run, but has not been seen in an editor. Cursor and Windsurf are prepared, not run.
  Renumbered from 070 to 044 at merge so ADRs stay sequential on main. Covers M7-02…M7-04
  (preparation only) and M7-06.
- **Context:** M7-02…M7-04 ask for Cursor, Windsurf and Kilo Code. The extension was only
  ever run in VS Code 1.144 (M7-01), and its README said other editors were "not claimed".
  Cursor and Windsurf are VS Code forks that install extensions from a `.vsix` or from Open VSX
  (they cannot use the Visual Studio Marketplace). Kilo Code is not an editor: it is an AI-agent
  extension for VS Code and JetBrains. On M7-06, escalations were one text line among retries
  and fallbacks (`ESCALATE task #2 → model: reason`). That line did not say which model the
  task escalated from, dropped the engine's triggers, and was never seen in an editor because
  no mock run escalated.
- **Decision:**
  - **One package, no per-editor code.** `apps/vscode-extension` stays the only extension.
    `extensions/{cursor,windsurf,kilo}/` is not created: no fork needs more today.
  - **Engines floor `^1.100.0`, unchanged.** VS Code 1.100 is the first release that loads
    ESM (`"type": "module"`) extensions (its release notes, "ESM support for extensions").
    Every API the extension calls is older. Base versions read on 2026-11-14: Cursor 1.128.0
    (Cursor forum: users' About panels and a staff reply; not in Cursor's own changelog),
    Windsurf 1.141.2 (Windsurf changelog). Both are above the floor.
  - **Guarded by tests, not by memory.** `@types/vscode` stays pinned to exactly the floor,
    so the type check rejects newer APIs. `src/editor-compat.test.ts` checks that the pin
    equals `engines.vscode` and lists every `vscode.*` API the code calls (a new one fails
    the test until someone checks it in the forks). It also rejects `enabledApiProposals`,
    extension dependencies, runtime packages and imports other than `vscode` and `node:*`.
  - **Open VSX metadata, no publishing.** The manifest adds `repository`, `homepage`, `bugs`,
    `keywords`, `galleryBanner` and a 128×128 icon (the 32×32 brand mark scaled up
    pixel-for-pixel). It stays `private`, version `0.0.0`, publisher `soot-local`. Publishing
    to Open VSX or the Marketplace needs Joseph's decision, a real publisher namespace and a
    release version.
  - **Docs:** the extension README gives install steps per editor from the same `.vsix`
    (`code` / `cursor` / `windsurf --install-extension`, or **Install from VSIX…**). It cites
    each fork's base version and labels everything except VS Code "not run". Kilo Code is
    described as running next to soot inside one of those editors.
  - **Escalations get their own block (M7-06).** The view model has
    `escalations: EscalationView[]` built from `escalate` events: task, the new attempt, the
    `from` model (the model of the attempt before; else the task's previous routing event),
    the `to` model, the level (from `attemptDetails`), the engine's reason and every
    trigger. Unknown values stay null and are shown as unknown. The tree has an
    **Escalations (N)** section with one node per escalation
    (`task #2 · claude-haiku-5-5 ──▶ gpt-6.1-terra · L1`) and children for from / to / why /
    triggers. The board has the same lines under `== Escalations (N) ==`, with ▲ in the legend.
    Other routing events move to **Retries and other events**.
  - **Palette inside the editor's theme (ADR-009).** The package contributes two theme
    colors: `soot.escalation` (orange `#ff7a1a` on dark and high-contrast themes, `#a84300`
    on light) and `soot.secondary` (cream `#e8dcc8`; `#6b5a3e` / `#5a4a30` on light). Tree
    icons (`ThemeIcon` codicons) use them. The editor keeps its own background, the
    near-black of the dark themes soot is designed for, and the light-theme shades pass 4.5:1
    on white. There is no webview: the blocks stay text.
- **Alternatives:**
  - Raising the floor to the forks' current bases (1.128 or 1.141): no API needs it, and it
    would lock out older installs.
  - Lowering the floor below 1.100: ESM would not load there; it would need a CommonJS build.
  - A webview run view with exact palette backgrounds: a bespoke UI that ADR-009 rejects, and
    it fights the editor's theme.
  - Hard-coded hex colors in the tree: not possible for tree icons, and unreadable on light
    themes.
  - Separate per-fork packages: duplicate code for no difference.
- **Consequences:**
  - The same `.vsix` is meant for VS Code, Cursor and Windsurf. Only VS Code is verified;
    M7-02 and M7-03 move to In Progress and M7-04 stays Not Started until a real run in each.
  - Escalations are now readable at a glance and carry the "from" model and the triggers.
    The mapping is unit-tested, and tested end to end with the real CLI on an escalated mock
    run. The `soot.runs` tree labels changed ("Escalations and retries" is now two sections),
    so anyone matching the old labels must update.
  - `pnpm --filter soot-vscode package:vsix` still needs a network connection: vsce is fetched
    with `pnpm dlx`.
- **Reversible:** Yes. The colors, metadata and sections are additive. The floor stays where
  it was.

## ADR-045: Keyless local models are probed and added at $0, tier low

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, on Joseph's request: "for local llms sometimes there are no
  token thats needed", then "lets start solving for each of these"). Implemented; verified
  with unit tests and fake HTTP servers on 127.0.0.1 only. Extends ADR-043; amends ADR-043's
  "no network discovery" alternative for local runtimes only.
- **Context:** ADR-043 adds models when a vendor key is set. Local runtimes (Ollama, LM
  Studio) serve an OpenAI-compatible API with no key, so the key check never found them and a
  user had to hand-write a models file. soot already supported keyless `openai-compatible`
  providers with `local: true` (M2-03) and could list a provider's models (`discoverModelIds`).
- **Decision:**
  - **Probe.** `probeLocalRuntimes` (`@soot/provider-adapters`) sends `GET <baseURL>/models`
    with no key to each runtime in parallel, with a 500 ms limit (`LOCAL_PROBE_TIMEOUT_MS`),
    and never throws: a runtime is `found`, `unreachable` or `error`. Defaults:
    `ollama` at `http://127.0.0.1:11434/v1` and `lmstudio` at `http://127.0.0.1:1234/v1`.
  - **Pool.** `addLocalModels` (`@soot/model-registry`, pure) adds each runtime that answered
    as `openai-compatible`, `local: true`, no `apiKeyEnv`, with its chat models (ids matching
    `embed` skipped, at most 32): price $0 with `source: "local runtime"`, tier `low`,
    `tools` and `structuredOutput` true, `origin: 'auto'`.
  - **Context window.** ADR-039 requires a stated window for local endpoints, and the listing
    does not report the loaded context. Ollama and LM Studio load models with 4096 tokens by
    default, so soot assumes 4096 (`LOCAL_DEFAULT_CONTEXT_WINDOW`); `"localModels":
{"contextWindow": N}` raises it.
  - **Settings.** `"localModels"` in soot.config.json: `true` (default), `false`, or
    `{ "urls"?: [...], "contextWindow"?: N }`. `SOOT_LOCAL_MODELS=off|0|false` turns probing
    off; `SOOT_LOCAL_MODEL_URLS` (comma-separated) replaces the URL list and wins over
    `urls`. `"autoModels": false` turns local probing off too.
  - **Override.** The models file wins: a runtime whose provider id or normalized base URL
    (`localhost` = `127.0.0.1`, trailing slash ignored) the file configures gets nothing.
  - **Where it runs.** The engine probes in `plan()`/`run`, `models()` and, from the CLI,
    before `config()`, and caches results per engine. Synchronous reads that did not probe
    (the dashboard's project panel) report `not-probed` rather than block on the network.
  - **Visible.** `soot config` and `soot models` list each runtime (added, not-running,
    no-models, error, configured, off, not-probed); JSON field `localModels`.
  - **Tests.** Engines in tests never probe by default (`SOOT_LOCAL_MODELS=off` in the Vitest
    env and the demo repo helper); probing tests opt in with a fake server URL. The existing
    live local test still skips when no runtime is listening.
- **Verification:** unit tests (settings, URL ids, merge, override, embed filter, cap, states);
  probe tests against fake servers (listing without an authorization header, closed port,
  HTTP 500, non-JSON, a server that never answers); CLI/engine tests where a fake runtime next
  to fake xAI and DeepSeek keys takes the spec Test 2 button task, while the dropdown and the
  auth bug still go to `xai/grok-4.3` and `xai/grok-4.7`. Not yet run against a real Ollama
  or LM Studio.
- **Alternatives:** an MCP bridge for local models (not needed: the runtimes already speak
  the OpenAI API soot uses); Ollama's native `/api/show` for context length (reports the
  model's trained maximum, not the loaded `num_ctx`, so it would overstate the window);
  marking capabilities unknown (would make every local model unroutable for soot's API
  runner); probing on every command including the synchronous dashboard read (would add
  network waits to page loads).
- **Consequences:** with a local runtime running, the cheapest low-complexity tasks go to it
  at $0, and a run makes up to two extra requests to 127.0.0.1 before planning (500 ms worst
  case each, in parallel). Small local models may fail tasks a hosted low-tier model would
  pass; escalation and measured history correct this. Tasks larger than the assumed window
  skip local models.
- **Reversible:** Yes. `"localModels": false` or `SOOT_LOCAL_MODELS=off` per project or
  shell; removing the merge call in the CLI removes it everywhere.

## ADR-046: The planning call counts in the cost report, the run budget and provider cooldowns

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, on Joseph's "lets start solving for each of these"; resolves
  GitHub issue #5). Implemented; verified with unit tests, mock model clients and the mock
  agent only. Amends ADR-034 and ADR-037 (planning cost was saved on the run but left out of
  the cost report and budget) and ADR-030 (cooldowns were recorded by task attempts only).
- **Context:** A model-decomposed run priced its planning call (`decomposition.costUsd`) but
  `soot cost`, the consolidated report and the run budget ignored it, so a run looked cheaper
  than it was and a tight budget could be exceeded before any task started. The planner call
  also ignored provider cooldowns.
- **Decision:**
  - **Cost report.** `buildCostReport(tasks, planning?)` (`@soot/observability`) takes the
    planning call and returns it as `planning` (label `planning (decomposition)`, model,
    reported tokens, `actualUsd`, `priced`), never inside a task or `byModel`. `totals.actual`
    stays the tasks' actuals; new `totals.run` = planning + tasks (`null` when either is
    unknown) with `planningUsd`. The text adds a "Planning (decomposition, not a task)" line
    and "Total actual with planning". Fixture plans have `planning: null` and unchanged totals.
  - **Persistence.** `soot.sqlite` gets a `run_planning` table (created on open; no schema
    version change), written right after the run is created, so `soot cost` shows planning
    for runs in progress too. Older runs have none.
  - **Budget.** After planning, if its priced cost alone exceeds `escalation.runBudgetUsd`,
    `plan()` fails with `decompositionFailure: "run-budget"` and the amounts; no run, worktree
    or task is created (the dashboard code is `planning_over_budget`). Otherwise
    `AdaptiveSupervisor` gets `planningSpendUsd`, which `runSpent()` includes, so every task's
    run-budget check sees it and the stop reason names it. Unknown planning cost (unpriced
    model, unreported usage) is not counted and soot warns when a run budget is set: the
    money is already spent, so refusing to continue would not protect the budget, and soot
    never invents a number. The plan preview caps its worst case at the run budget minus the
    planning already spent (its basis says "per run including planning").
  - **Dashboard.** The overview's reported Cost tile and "actual (reported)" chart sum each
    run's `totals.run.usd` (planning + tasks; tasks only for a report saved before this ADR);
    a run whose planning cost is unknown is left out of that sum and the coverage says so.
  - **Cooldowns.** Before a planner call, soot reads the cooldowns in `soot.sqlite`; a
    provider in cooldown makes the decomposer `unusable` with the reason and end time (recorded
    prompts still run from fixtures). A planner call that fails with a provider error of kind
    `unavailable`, `rate-limited` (honouring retry-after), `timeout` or `auth` marks the
    provider unavailable through `ProviderHealth`, as task attempts and `generateWithFallback`
    do; the failure output names the cooldown. `ModelDecompositionError` now carries the
    provider error's kind and retry-after for this.
- **Verification:** unit tests (planning line, run totals, unpriced, fixture; supervisor run
  budget with planning); engine tests with mock clients: priced planning in `soot cost` and the
  run report, unpriced planning stays unknown with the warning, planning alone over the budget
  stops before any task (no branch, no run recorded), planning plus a task over a budget the
  task alone fits stops the task with the planning amount in the reason, an outage records a
  cooldown that makes the next planner call skip the provider, HTTP 400 records none, fixture
  plans unchanged; the preview's worst case is capped at budget minus planning; the dashboard
  overview's reported cost includes planning.
- **Alternatives:** folding planning into `totals.actual` (would change a field existing views
  read as task spend); recording planning as a pseudo-task in `attempt_spend` (would leak into
  task views and history); refusing to run when planning is unpriced and a budget is set
  (blocks work after the money is spent, without protecting anything).
- **Consequences:** budgets are honest for priced planners; a budget smaller than the planning
  call now fails the run before tasks. Tokens spent on an answer that fails validation are
  still not counted (the error carries no usage).
- **Reversible:** Yes. Drop the `planning` argument and the supervisor option; the table is
  additive.

## ADR-047: Claude Code and Codex runners are profiles over the generic ACP driver

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi authorised the slice on Joseph's request; Sweed chose the details
  under ADR-012). Implemented; tested against simulated adapters only. Renumbered from
  ADR-050 on merge. Refines ADR-027 and ADR-028.
- **Context:** M6-04 / M6-05 (GitHub issues #1, #2) ask for a way to run each task _through_
  Claude Code and Codex. Both harnesses have ACP adapters that a user can install and sign in
  to (the Claude Agent SDK adapter, `agentclientprotocol/claude-agent-acp`, and the Codex
  adapter, `zed-industries/codex-acp` → `agentclientprotocol/codex-acp`). soot already has a
  generic ACP driver that answers permissions only through its approval gate, enforces the
  worktree and write lease on ACP file calls, applies routed models through a `model` option,
  and never signs in. The issues say: use that driver, keep any wrapper thin, vendor no SDK,
  and claim nothing without a recorded real run. This box must not install or run any vendor
  binary or use any login.
- **Decision:**
  - **ACP profiles, not dedicated CLI runners.** `createHarnessRunner('claude-code' | 'codex')`
    (`@soot/harness-adapters`) builds an `AcpAgentRunner` with a per-harness profile. A
    dedicated runner per CLI (for example a non-interactive JSON-output mode) would need its
    own output parser per vendor, its own permission plumbing (CLI modes have no
    per-call approval round trip that soot's gate could answer, so the choice would be "skip
    approvals" or "refuse every action"), and its own file guard; ACP already gives all three in
    one tested path. So the profiles reuse the driver and add only what differs per harness.
  - **What a profile adds.** (1) Its own config entry: `harnesses.claude-code` /
    `harnesses.codex` in soot.config.json (`command`, `args`, `passEnv`, optional `models`,
    `allowedModes`, `startupTimeoutMs`, `cancelGraceMs`), selected with
    `--agent claude-code` / `--agent codex` (engine `AgentMode` `{ kind: 'acp', harness }`, so
    routing history and route records behave as for `--agent acp`). (2) Known bypass mode ids
    from the adapters' public sources: Claude Code `bypassPermissions`
    (`claude-agent-acp` `src/session-mode.ts`); Codex `agent-full-access` (approval policy
    `never`, `danger-full-access` sandbox; `codex-acp` `src/AgentMode.ts`), plus `full-access`
    defensively. (3) Self-approving modes for an honest note (Claude Code `auto`,
    `acceptEdits`; Codex `agent` (auto review, its default), `workspace-write`). (4) A sign-in
    hint naming the harness.
  - **Modes: read, never change.** The generic driver now reads the session mode the agent
    reports (`modes.currentModeId`, a `mode`-category select option, and later
    `current_mode_update` / `config_option_update`). A bypass mode (the profile's list plus
    `KNOWN_BYPASS_MODES`, applied to `--agent acp` too) refuses the task before the prompt
    (`blocked`); an agent that switches into one mid-turn is sent `session/cancel` and the task
    is refused. With `allowedModes`, any other (or an unreported) mode is refused. soot still
    never calls `session/set_mode` or sets a `mode` option; the user changes modes in the
    harness. Self-approving modes run, with a `decision` finding that the harness may approve
    some actions itself by the user's own setting.
  - **Approvals unchanged.** Same gate as ADR-027: approved → the adapter's `allow_once` option
    (whatever its id), never `allow_always`; denied or unattended → `reject_once`, the task is
    refused.
  - **Bypass arguments refused in config.** `--dangerously-*`, `--allow-dangerously-*`,
    `--yolo`, `--full-auto`, anything containing `bypassPermissions`, `danger-full-access` or
    `agent-full-access`, `-a never` / `--ask-for-approval never`, and `approval_policy="never"`
    are rejected by the config schema for `harnesses.*` and for `acpAgent`.
  - **Spawn only what the user configured.** `harnesses.*.command` must be an absolute path
    (no `PATH` lookup by soot), no shell, cwd = worktree, the ADR-027 scrubbed environment,
    credential-like `passEnv` names rejected.
  - **Sign-in.** ACP `auth_required` at `session/new` _or_ at the first `session/prompt` blocks
    the task with "sign in to <harness> yourself"; soot never calls `authenticate`. New in the
    driver for every ACP agent: `initialize` + `session/new` must finish within
    `startupTimeoutMs` (default 60 s), and an abort during startup ends the process, so an
    adapter waiting for a login cannot hang an attempt.
  - **Model routing.** As ADR-028, plus an optional user-provided `models` map (soot ref →
    adapter value, e.g. an alias). A mapped value the adapter does not offer is "route not
    applied" with the reason. No token counts are invented (ACP v1 reports none); cost only from
    an agent `usage_update` in USD.
  - **Status.** `HARNESS_SUPPORT` uses a new value `acp-profile-simulated` for both;
    `verifiedEndToEnd` stays `false`. M6-04 / M6-05 are "Implemented (simulated only)";
    Milestone 6 stays In Progress.
  - **Test doubles.** `simulatedHarnessScript(id)` scripts soot's mock ACP agent to look like
    each adapter: its mode ids (from the sources above), and illustrative agent names, model
    values and permission option ids. The mock agent gained session modes (as `modes` and/or a
    `mode` config option), mid-turn mode switches, custom permission options, auth-required
    at prompt, and a startup hang.
- **Verification:** unit tests per harness against the simulated adapters (in process): runs a
  task, allow-once picks the adapter's own allow-once id, deny and unattended reject, sign-in at
  `session/new` and at prompt, bypass mode at start and mid-turn, self-approving note,
  `allowedModes`, cancel, startup timeout, abort during startup, models map applied / not
  offered, bare-id match, refusing adapter, bypass-argument guard. CLI end to end over stdio
  with the mock ACP agent binary as the configured adapter: spec Test 1 with each harness
  (permission refused, other task verified and merged, env scrubbed, only the `model` option
  set), bypass mode (no prompt sent), sign-in needed, config refusals. Mutation checks on the
  allow-once choice, bypass check, mid-turn watch, auth-at-prompt, startup timer, startup abort,
  argument guard and models map each fail tests.
- **Alternatives:** dedicated runners driving each CLI's non-interactive JSON mode (reasons
  above); vendor SDKs as optional peers (not needed: the ACP adapters are the user's own
  install, and soot speaks only the open protocol); switching the adapter into an asking mode
  (would change the user's settings); treating self-approving modes as bypass (would make the
  Codex default unusable; the user can require asking modes with `allowedModes`).
- **Consequences:** a user with either adapter installed and signed in can point soot at it.
  Nothing about the real adapters is verified: their model values, permission option ids,
  error codes for sign-in and whether they use the client's file methods or their own tools
  are unknown until a recorded run. Adapter-side edits made with the harness's own tools bypass
  soot's ACP file guard; soot's diff, write-lease check, protected paths and checks still apply
  inside the worktree, and there is still no OS sandbox outside it.
- **Reversible:** Yes. The profiles are one module and one optional config key; removing them
  leaves `--agent acp` as before (the mode guard, startup limit and argument guard can stay).
- **Amendment (2026-11-16, first real run: Claude Code, M6-04 Verified; Tim, macOS 26.6.2,
  Node 26.10.0, soot `main` aa2cc65):** `@agentclientprotocol/claude-agent-acp` 0.107.0
  (bundled Claude Code 2.1.323, claude.ai login) was installed by the user (`npm i -g`, pinned)
  and named as `harnesses.claude-code.command`. Repo: a copy of `examples/demo-app` at
  `~/soot-m6/demo-app`, state in `~/soot-m6/state` (both under the hidden home, like the
  default `~/.soot`). Prompt: spec §17 Test 1 (recorded fixture). `soot run ... --agent
claude-code --interactive --run-id m6-04-cc`: both tasks routed to
  `anthropic/claude-haiku-5-5` and applied as the adapter's `model` = `haiku`; Claude Code read
  the files and asked three times over ACP to edit (`.btn-primary` in `button.css`, `<title>`
  and `<h1>` in `index.html`); each request reached soot's gate and the person approved it in
  the terminal; soot diffed each worktree, ran test, lint and the acceptance check under
  `sandbox-exec` (all passed), merged both, re-ran final validation (passed), and fast-forwarded
  `main` 3ab4265 → 49f67f5 after a fourth approval. COMPLETE, 2/2. The audit log holds the
  three `harness-permission` approvals and the `integrate-into-working-tree` approval.
  - **What the real adapter needed** (three unattended probes before the run, $0.005 in all):
    (1) with no `permissions.defaultMode`, the adapter starts sessions in `auto`; soot refused it
    under `allowedModes: ["default"]` as designed. A project `.claude/settings.json` with
    `{"permissions": {"defaultMode": "default"}}` in the repo (a harness-side setting, as this
    ADR asks) fixed it. (2) Then "requires authentication": on macOS Claude Code keeps its
    login in the Keychain, under the hidden home. `claude auth status --json` inside soot's
    sandbox reported `loggedIn: false` by default, still false with `~/.claude.json` and
    `~/.claude` readable, and `true` with only `~/Library/Keychains` readable. So the
    documented setup adds `"sandbox": {"network": true, "readPaths": ["<home>/Library/Keychains"]}`.
    That is a deliberate widening: the agent process may read the keychain files (items stay
    behind the Keychain's own access control); soot still never passes a credential variable
    and never makes a home dotfile writable. The sandbox gives Claude Code no write access to
    `~/.claude` or `~/.claude.json`; that did not stop the run. (3) With both, the unattended probe showed the edit
    requests reaching soot and being refused, as designed.
  - **Answers to this ADR's open questions, for this adapter version:** model values are the
    aliases (`haiku`, `opus`, ...) via the `models` map; the adapter reports sign-in missing so
    soot blocks the task (no login attempt); edits arrive as ACP permission requests for the
    adapter's own `Edit` tool, so soot's gate, diff, write lease, protected paths and checks,
    plus the OS sandbox, are what bound them.
  - **Cost:** soot recorded $0.006117 "actual" from the adapter's `usage_update` (Claude Code's
    own `total_cost_usd`, at API list prices); tokens are not reported over ACP. On a claude.ai
    subscription that figure is not billed per token. Left as is; TECHNICAL_DEBT notes it.
  - **Fixes from the run (same change):** the reason a harness task was blocked is now shown
    (`agent reported blocked: <the agent's summary>` in the report, `agent is blocked: <summary>;
another model would not help` in the decision log; one line, escapes and control characters
    stripped, keys redacted, long text keeps its start and end), instead of only "blocked on
    missing or ambiguous input"; and a log line printed while an approval question is open no
    longer lands on the prompt line: it goes on its own line and the question is asked again.
  - **Status:** `HARNESS_SUPPORT` marks `claude-code` `acp-profile-verified` /
    `verifiedEndToEnd: true` with the run named; labels say "verified in one recorded real run".
    One run, one OS, one adapter version, a recorded prompt: not a support matrix. Codex (M6-05)
    is unchanged (simulated only). Whether M6's exit criterion ("invokes orchestration from a
    supported harness") also needs the skill or MCP path used from inside Claude Code is left
    to Mochi; neither has been run inside Claude Code.

## ADR-048: `--agent api` accepts targeted `replace` edits; whole-file replies still work

- **Date:** 2026-11-14
- **Status:** Accepted (issue #4; Joseph: "lets start solving for each of these"). Designed by
  Lumen (propose-only research), built by Mochi. Implemented; verified with unit, runner and
  end-to-end tests against a fake OpenAI-compatible server. Amends ADR-039 (reply format and
  per-file send cap). Renumbered from ADR-060 to ADR-048 at merge so ADRs stay sequential
  on main.
- **Context:** ADR-039 asks the routed model for the complete new contents of every file it
  changes. Files over 64 KiB are not sent, so they cannot be edited, and the reply (and output
  tokens) grows with the file, not the change. Reading the runner also showed three gaps: it
  never checked the write lease before writing (only the post-commit scope check caught it),
  a failing write after earlier ones left those files written and threw out of `run()`, and a
  whole-file reply could overwrite a file the model was never shown. Aider's published
  benchmarks show partial-edit formats are well formed less often than whole files on weaker
  models, and unified diffs only work with fuzzy patching (aider.chat/docs/unified-diffs.html,
  /docs/leaderboards). Anthropic's text editor tool and OpenAI's GPT-4.1 guide both describe
  exact old-text/new-text edits without line numbers as the reliable pattern.
- **Decision:**
  - The reply envelope is unchanged (`{summary, edits, notes?}`). An edit is one of
    `{"op":"replace","path","old","new"}` (replace exactly one occurrence of `old`),
    `{"op":"create","path","content"}` (file must not exist), or the ADR-039
    `{"path","content"}` whole-file form (`"op":"write"` optional). No deletes, no diffs, no
    line numbers.
  - Every path passes ADR-039's `checkEditPath` (now also refusing a path below a file)
    **and** must be inside the task's write lease before anything is written. The post-commit
    scope and protected-path checks are unchanged and stay the authority.
  - `old` must occur exactly once in the current file (overlapping occurrences count).
    Matching is exact, except that CRLF files are matched with line endings normalised (and
    written back as CRLF), a UTF-8 BOM is kept and ignored for matching, and one line-aligned
    trailing-whitespace-insensitive pass is tried when there is no exact match (still exactly
    once). Mixed-EOL files match raw bytes only. No other fuzzy matching. Replace ops on one
    file may not overlap (adjacent is fine) and are located against the original text;
    `old === new` is refused as a model mistake. A whole-file write to an existing file the
    model was not shown in full is refused, in both formats. Binary or non-UTF-8 files cannot
    take `replace` edits.
  - All edits are planned in memory first and every failure is reported (up to 20). Then
    files are written with temp file + rename (keeping the file mode); if any write fails,
    every written file is restored, temp files and new directories are removed, and the try
    ends `failed` instead of throwing. A file that changed on disk between planning and
    writing aborts with nothing written.
  - A reply that does not apply gets the existing single repair round (the round budget
    stays two calls per try, under `modelCallTimeoutMs`) with the exact failures, and, for
    failed files the model saw in full and that are at most 64 KiB, the option to send the
    whole file. After that the attempt is `failed` (retryable via escalation) with the failures
    as findings. soot never falls back to a fuzzy apply or an implicit whole-file rewrite.
  - Limits apply to the edit payload: 60 edits, `old` ≤ 32 KiB, `new` ≤ 64 KiB, whole/create
    content ≤ 512 KiB, ≤ 512 KiB per reply, ≤ 1 MiB per resulting file. A file the task may
    write is sent up to 256 KiB (was 64 KiB; read-only files keep 64 KiB; the 256 KiB total
    budget is unchanged) with the header note `edit with "replace" only` when over 64 KiB.
  - `apiEditFormat` in soot.config.json: `"auto"` (default) as above; `"whole"` restores the
    ADR-039 prompt, reply schema and 64 KiB per-file cap. The lease pre-check, the not-seen
    rule, all-or-nothing writes and the repair round for edits that do not apply hold in both.
- **Verification:** `tests/api-edits.test.ts` (planner and applier: unique, ambiguous,
  missing, trailing whitespace, indentation drift refused, CRLF, mixed EOL, BOM, reverse
  order, overlap, adjacent, no-op, create/exists, missing file, not-seen, mixed ops, delete
  refused, path escape, symlinks, outside lease, binary, size limits, all failures reported,
  rollback on a failing write, file changed after planning, file mode kept);
  `tests/api-runner.test.ts` (replace applied with the new prompt, repair round fixes an
  ambiguous edit, whole-file fallback in the repair round, two bad rounds → failed with
  findings and nothing written, 100 KiB writable file sent in `auto` but not in `whole`,
  `whole` sends the ADR-039 prompt verbatim and refuses `replace`, out-of-lease edit refused,
  unseen file not overwritten); `tests/api-run-end-to-end.test.ts` (`soot run --agent api
--apply` replaces one line in a ~80 KiB stylesheet; the landed diff is 1 line). No live
  provider call in CI.
- **Alternatives:** unified diffs (need fuzzy hunk application, line numbers unreliable);
  OpenAI V4A (trained-in for OpenAI models, unproven across soot's other providers, larger
  parser); text SEARCH/REPLACE blocks (best-documented, but a second non-JSON envelope; kept
  as the next step if JSON escaping drives failures); provider-native editor tools (multi-round
  tool loop, per-vendor code; ADR-039 already declined a tool loop); fuzzy/first-match apply
  like Aider (silent misapplies conflict with "fail clearly").
- **Consequences:** Tasks can edit files up to 256 KiB and replies scale with the change.
  More of a writable file may be sent to the provider than before. Weaker models may produce
  more unusable replies than with whole files; the repair round, whole-file fallback,
  escalation and `apiEditFormat: "whole"` bound that. Deletes still are not possible from
  `--agent api`. Per-model edit formats and files over 256 KiB are left for later.
- **Reversible:** Yes (`apiEditFormat: "whole"`, or revert; no state schema change).

## ADR-049: Gemini (`google`) and OpenRouter (`openrouter`) provider kinds, opt-in only

- **Date:** 2026-11-14
- **Status:** Accepted at merge. Implemented; verified with mocked HTTP and fake keys only.
  Renumbered from ADR-061 to ADR-049 at merge so ADRs stay sequential on main. Covers GitHub
  issue #9.
- **Context:** Issue #9. `GEMINI_API_KEY` and `OPENROUTER_API_KEY` were reserved in
  `.env.example`, and users had to hand-configure them as `openai-compatible`. Gemini's
  OpenAI-compatible endpoint is marked beta by Google. OpenRouter returns some errors as
  HTTP 200 with an `error` body, which soot classified as `unknown` (crash). Both vendors
  use HTTP 402 for exhausted credits, which soot classified as `invalid-request` (crash).
- **Decision:**
  1. Add provider kind `google`, built on `@ai-sdk/google` (exact pin 4.0.118, which shares
     `@ai-sdk/provider` / `provider-utils` with soot's existing pins). The key is always
     passed explicitly from `apiKeyEnv` (ADR-022); the SDK's own `GOOGLE_GENERATIVE_AI_API_KEY`
     env fallback is never relied on (test U-G11). `DEFAULT_HOST.google =
generativelanguage.googleapis.com`, so the existing Gemini catalog prices apply.
  2. Add provider kind `openrouter`, built on the existing `@ai-sdk/openai-compatible` client
     with default base URL `https://openrouter.ai/api/v1` and a fetch wrapper that (a)
     rewrites HTTP-200 `{error}` bodies to the error's status code, (b) adds the optional
     `routing` preferences as the request's `provider` object, and (c) sends attribution
     headers only when configured. No new OpenRouter SDK dependency.
  3. Map HTTP 402 to `auth` for every provider (fallback, no retry). A 402 that carries
     `Retry-After` maps to `rate-limited`.
  4. **Opt-in only.** Neither kind is added to the auto pool (ADR-043 `KNOWN_PROVIDERS`). A
     set key does nothing until a provider of that kind is declared in the models file.
     `soot config` only hints that a key is set but unused, and never prints the value.
  5. Tests use fake HTTP and fake keys only. Live tests are not added; they remain blocked
     on BYOK (ADR-011). Discovery for both kinds is library-only and never runs automatically.
  6. `Usage.reportedCostUsd` from OpenRouter `usage.cost` is deferred: 1 credit = 1 USD is
     not confirmed. Mid-stream OpenRouter SSE errors are deferred; the API runner only uses
     non-streaming `generate` today. `routing.dataCollection` is recommended as `"deny"` in
     docs, not forced in code.
- **Alternatives:** a hand-written Gemini REST client (maintenance); `@openrouter/ai-sdk-provider`
  (same 200-error gap, and it bundles a second `provider-utils` copy); auto-detecting either
  key (violates opt-in); shipping only the docs-only OpenRouter minimum (the issue's floor,
  included as a documented `openai-compatible` path and test U-O10, but the dedicated kind
  is what this ADR chooses).
- **Consequences:**
  - One new runtime dependency (`@ai-sdk/google`).
  - OpenRouter models are unpriced unless the user sets `pricing` (no catalog rows; prices
    vary by routed provider).
  - The 402 → `auth` change is vendor-neutral and affects every provider.
  - Not live-verified against Gemini or OpenRouter; fixtures are doc-derived.
- **Reversible:** Yes. Remove the two kinds, the 402 mapping, and the dependency pin.

## ADR-050: Live acceptance runs and the first savings benchmark; M2-07 is met

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, under its engineering grant; Joseph approved real runs with his
  xAI and DeepSeek keys and a spend cap of $3).
- **Context:** The spec's acceptance scenarios (§17 Tests 1 to 6) had run only with the mock
  agent, so M6-07 was Blocked and M6-08 (the cost benchmark, issue #3) Not Started. The spec
  forbids savings claims without benchmark data (§504). Status docs still said no live model
  had run, although ADR-039 recorded live DeepSeek and xAI runs on 2026-11-13, and left open
  whether that met M2-07 (real execution on two independent providers with user keys).
- **Decision:**
  - **Benchmark.** `scripts/benchmark.mjs` runs a fixed task set (`examples/bench-app`: six
    prompts, seven tasks, recorded fixtures, protected acceptance tests) two ways: soot's
    routing over the auto pool from the keys that are set, and a baseline with only the
    pool's most expensive model (highest list output price). Each run gets a fresh repo copy
    and data dir; pass/fail is the bench app's own acceptance and project tests on the landed
    tree; cost is soot's actual cost from reported tokens; unknown stays unknown. It spends
    money, so it refuses without `--live` or when `CI` is set, and no test or CI step runs it.
    `--max-usd` stops it before the next run once known spend reaches the cap.
  - **Results** are published with method, raw data and caveats in
    `docs/benchmarks/2026-11-14.md` and `.json`: three repetitions with xAI and DeepSeek. On
    the 13 paired runs where both arms passed with known cost, routed $0.0190 vs baseline
    $0.1288. Routed passed 15/18, baseline 14/18. The high-complexity prompt failed in both
    arms (same model, 120 s call limit). The title + button prompt was first run on spec Test
    1's fixture, whose "No other page text changes" contradicted the bench app's acceptance
    test (both `<title>` and `<h1>`). The baseline went 0/3 there and routed passed only by
    escalating. The bench app now has its own fixture for a reworded prompt that asks for
    both, and the re-run passed 3/3 in both arms. That is all soot may claim; README and the
    routing guide quote it with the sample size.
  - **Acceptance runs** (`docs/benchmarks/2026-11-14-acceptance.md`): Tests 1 and 2 passed
    and landed; Test 4 ran on both providers with implementation and tests verified and the
    read-only review unverified by design; Test 3 started cheap but did not escalate from
    theme complexity (live escalation was seen in Test 1 and the benchmark, from repeated
    failed checks); Test 6 was run live for a provider outage (fallback worked) and model
    timeouts (retries, cross-provider fallback, attempt limit, finished task kept). Rate
    limits, invalid output, agent crash and resume were not run live.
  - **Status.** M2-07 **Verified**: xAI and DeepSeek are independent providers, both ran
    tasks with the user's own keys, recorded here and in ADR-039; several models were
    invoked and selected per task, and live failures were handled. Milestone 2 stays In
    Progress because M2-03 and M2-09 are not verified live. M6-07 **Verified** (Tests 1, 2,
    4 recorded live, with the Test 4 caveats above). M6-08 **Verified** (measured, published,
    small). Milestone 6 stays In Progress (no real harness, M6-04/05).
- **Verification:** the runs themselves (2026-11-14, about 12:44 to 1:33 PM PT, soot built
  from `5dfbd8d`), and a smoke run of benchmark prompt 2 in both arms after rebasing onto
  `dd6ff34` (passed), and the prompt 1 re-run (about 2:19 PM PT, built from `6c9b1e1`, $0.0127).
  Live spend: $0.33 known for all runs on this branch (benchmark $0.26, acceptance $0.07); 21 timed-out calls reported no usage, so their cost, if billed, is unknown.
  `bash scripts/ci.sh` with all four key variables unset passes and makes no live call.
- **Alternatives:** a benchmark inside Vitest behind an env flag (too easy to run by
  accident and spend money); letting a model decompose each prompt (adds noise and planning
  cost, and the arms would run different tasks); choosing the baseline by hand (the
  pool's most expensive model is mechanical and reproducible); raising the 120 s call limit
  for the high-complexity prompt (would measure a configuration users do not get by
  default); marking Milestone 2 Completed (two of its tasks are still unverified live).
- **Consequences:** soot has its first real savings number, and the caveats travel with it.
  Two follow-ups came out of the data: retries should see a bounded tail of the failed
  check's output (TECHNICAL_DEBT), and a high-tier model in the pool (Anthropic or OpenAI
  keys) is needed before the high-complexity prompt can say anything about routing.
- **Reversible:** Yes. The script and docs can be removed; statuses go back if a later run
  contradicts them.

## ADR-051: Process sandbox for commands soot launches for an agent

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, holding Joseph's approval authority: "a process sandbox for
  agent commands", queued after the Claude Code and Codex runners). Implemented. The Linux
  `bwrap` backend was exercised for real on the development box (bubblewrap 0.12.0, Linux
  6.12); the macOS `sandbox-exec` backend was first run on a Mac on 2026-11-15 (see the
  amendment below); Windows has no backend. Amends the "no OS sandbox" consequences of ADR-025 and ADR-027.
  (Numbered 051 because ADR-050, the savings benchmark, was still being built; it merged
  after this ADR. Based on `main` dd6ff34, after ADR-044 to ADR-049.)
- **Context:** Worktrees isolate git state, not processes (TECHNICAL_DEBT). Every process soot
  starts for an agent ran with the user's full rights: it could write anywhere the user can,
  read home dotfiles, reach the network, and open soot's own state. The diff check only sees the
  worktree. Spawn sites in `main` (dd6ff34), found by reading every `child_process` use:
  1. `runCheck` (`packages/integrations/src/commands.ts`): soot-run validation commands,
     called per task by `IsolatedTaskRunner.#verify` (`runner.ts`) and for final validation of
     the integrated tree by `runCodebaseWorkflow` (`workflow.ts`). **Covered.**
  2. `spawnAcpAgent` (`packages/harness-adapters/src/acp/spawn.ts`): the user-configured ACP
     agent process for `--agent acp`, one per attempt, used by the engine
     (`apps/cli/src/engine.ts`). **Covered**: the agent and every tool it runs itself inherit
     the sandbox.
  3. The direct-API runner (`apps/cli/src/api-runner.ts`) spawns nothing: the model returns
     whole files or targeted `replace`/`create` edits that soot applies all-or-nothing
     (ADR-039, ADR-048) and "never runs commands". Nothing to wrap; recorded here so nobody
     assumes a tool or shell step exists.
  4. Not agent work, deliberately **not** sandboxed: soot's own `git` plumbing
     (`packages/integrations/src/git.ts`; it must write the repository's refs and worktrees),
     `soot dashboard --open` (`apps/cli/src/open-url.ts`, the user's browser), and the VS Code
     extension spawning the soot CLI (`apps/vscode-extension/src/core/soot-cli.ts`).
  5. The Claude Code and Codex runners (ADR-047, `createHarnessRunner` in
     `packages/harness-adapters/src/acp/harness-profiles.ts`) spawn their adapter through
     `spawnAcpAgent`. **Covered**: the engine passes its `Sandbox` (`HarnessRunnerOptions.sandbox`
     → `spawnAcpAgent(config, env, { sandbox })`).
  6. Checked in #20–#24 (ADR-044 to ADR-049): no new process spawns. The local-model probe
     (ADR-045, `packages/provider-adapters/src/local-probe.ts`) is an HTTP `GET <baseURL>/models`
     from soot itself with no key, not a process and not agent work, so it is not sandboxed. The
     editor support (ADR-044) reuses the extension's existing CLI spawn (item 4).
- **Decision:**
  - **One interface, backends per OS, nothing installed.** `Sandbox` (`@soot/agent-runtime`,
    `sandbox.ts`) wraps an argument vector for one worktree (`prepare`) and says what it is:
    `backend` (`bwrap` | `sandbox-exec` | `none`), `isolation` (true only for a real backend),
    `network`, `reason`, and `blocked`. `runSandboxed` (`sandbox-process.ts`) runs a command to
    completion under it. `resolveSandbox(settings, host)` picks the backend:
    - `auto` (default): Linux uses `bwrap` if it is on `PATH` (or `bwrapPath`) **and** a one-off
      probe with soot's flags succeeds (user namespaces can be disabled); macOS uses
      `/usr/bin/sandbox-exec` after a probe; anything else, or a failed probe, gets `none`.
    - `bwrap` / `sandbox-exec`: that backend or nothing. A named backend that is unavailable
      **blocks** instead of falling back.
    - `none`: the fallback on purpose.
  - **Policy: deny by default** (`buildSandboxPolicy`). Writable: the task worktree, plus
    `writePaths`, plus a private temp dir. Hidden: the user's home and soot's state directory
    (database, reports, audit log, other tasks' worktrees). Re-exposed read-only inside hidden
    places: the repository's main tree and its git common dir (so `git` and `node_modules`
    resolution work), the install prefix of an executable that lives there (never a whole
    hidden location), and `readPaths`. Read-only even inside a writable root: the git common
    dir and the worktree's `.git` pointer file. Network: off unless `network: true`. The cwd
    must be a task worktree (never `/`, home, the state dir, or an ancestor of them).
    `writePaths` may never be `/`, home or an ancestor of it, a dotfile or dot-directory in
    home, anything with a `.git` segment, or soot's state dir (checked when the config is
    loaded and again with the real state dir).
  - **bwrap** (`bwrapArgs`): `--die-with-parent --new-session --unshare-pid --unshare-ipc
--unshare-uts --unshare-cgroup-try [--unshare-net] --ro-bind / / --dev /dev --proc /proc
--tmpfs /tmp`, then `--tmpfs` over each hidden location, `--ro-bind-try` for re-exposed
    paths, `--bind` for the worktree (`--bind-try` for extras), `--ro-bind-try` over git
    internals, and `--remount-ro` on each hidden location last, so writes there fail instead of
    landing in a throwaway tmpfs. `--chdir <worktree> --setenv TMPDIR /tmp -- argv`.
  - **sandbox-exec** (`seatbeltProfile`, `sandboxExecArgs`): a generated `(deny default)` SBPL
    profile; process, signal and sysctl basics allowed; `file-read*` allowed except hidden
    locations, then re-exposed paths; `file-read* file-write*` only for the worktree, extras and
    a per-command `mkdtemp` dir (removed afterwards, `TMPDIR` points at it); `deny
file-write*` on git internals last; `(allow network*)` only when configured. Every path is
    passed as a `-D NAME=value` parameter and referenced with `(param "NAME")`, never spliced
    into the profile text. `mach-lookup` is allowed broadly (many tools need it).
  - **Fallback `none` claims nothing.** `isolation: false`, and it reports `network: true`
    because it cannot stop network. It keeps soot's own protections for every backend: argument
    vector only (no shell), environment allowlist with credential-like names stripped again at
    this layer (`SECRET_ENV_NAME`; the same pattern now refuses `acpAgent.passEnv` names), cwd
    pinned to the worktree, timeout, the whole process group killed (`detached` +
    `kill(-pid)`) on timeout, cancellation and after the leader exits, and an output cap (16 MiB
    total, then the process is killed; a bounded tail is kept).
  - **Required.** `required: true` (or a named backend that is unavailable) sets `blocked`:
    `IsolatedTaskRunner` returns every task `blocked` before its worktree or agent starts
    (audit `sandbox-blocked`), `runCheck` refuses, and `spawnAcpAgent` throws. `required: true`
    with `mode: "none"` is a config error.
  - **Config.** `sandbox` in `soot.config.json`: `mode` (`auto` | `bwrap` | `sandbox-exec` |
    `none`, default `auto`), `network` (false), `readPaths`, `writePaths` (absolute, max 32),
    `required` (false), `bwrapPath`. Strict schema; errors name the field and the reason.
    The engine takes `home` and `PATH` from the environment soot was started with.
  - **Recorded honestly.** `CheckEvidence.sandbox` (backend, or `null` when the command never
    started) flows into the report and `soot status`. `soot.sqlite` schema v6 adds
    `command_runs` (run, task, attempt, stage, name, status, exit code, sandbox) for every
    soot-run check, shown as `commands` in `soot status --json`. The saved report, `soot run`,
    `soot status` and `soot config` (`sandbox` in `--json`) show the backend and whether it is
    real isolation. The dashboard shows each check's backend and the run's; a check or run
    with no record shows `unknown` (ADR-031), never a guess.
- **Verification (this box, Linux, bwrap 0.12.0):** unit tests for protected paths, env
  stripping, policy, backend choice, `bwrap` argv (flags and bind order) and the Seatbelt
  profile/argv (without the binaries). Real `bwrap` tests (skipped where bwrap does not work):
  a write outside the worktree fails and nothing appears on the host, home and the DB are
  neither readable nor writable, git internals are `EROFS`, a TCP connect to 1.1.1.1 fails
  with `ENETUNREACH` and only `lo` exists, a timeout kills the sandbox; the ACP mock agent runs
  under bwrap end to end; a configured check that writes outside its worktree fails through the
  CLI. Fallback tests pin down its limits: secrets stripped, no shell, grandchildren killed,
  output cap, and that it does **not** stop a write outside the worktree. Mutation checks: 14
  single mutations, 13 killed (no `--unshare-net`, no hidden tmpfs, no `--remount-ro`, no
  read-only git binds, secrets kept, dotfile guard removed, `.git` guard removed, silent
  fallback for a named backend, `required` ignored, fallback claiming no network, fallback cwd
  guard removed, no output cap, task gate removed). One survived: killing only the child
  instead of its process group on timeout, because the second group kill after the leader exits
  still reaps grandchildren; removing both group kills is killed by the grandchild test.
- **Alternatives:** containers (Docker/Podman, container-use): heavier, often not installed,
  and against "only what the OS has"; Landlock/seccomp directly from Node (needs a native
  addon); `firejail` (setuid, not on most systems); asking each harness to sandbox itself
  (Codex has its own, others differ; soot could not show what ran where); a read-allowlist
  instead of read-only root (too many system paths differ per distro to keep tools working).
- **Consequences:** On Linux with working bwrap, a check or ACP agent cannot write outside its
  worktree, read home or soot's state, or reach the network unless configured. Real harnesses
  need `network: true` and `writePaths`/`readPaths` for their own state outside home (their
  dotfile state in home cannot be made writable by design); this is untested with any vendor
  harness. Tools that write caches into home fail under bwrap (home is empty and read-only).
  The fallback is clearly labelled as not isolation. Without bwrap on GitHub's runners the CI
  integration tests are skipped, not faked.
- **Reversible:** Yes. `"sandbox": { "mode": "none" }` restores the old behavior per project
  (plus the new env strip, process-group kill and output cap). The schema-v6 table is additive.
- **Amendment (2026-11-15, first run on a Mac; Tim, macOS 26.6, Node 26.10):** the keyless
  quick start (`examples/demo-app`, `--agent mock`) failed every check under `sandbox-exec`, and
  each task escalated through five attempts. Worktrees live in the state dir (by default
  `~/.soot/worktrees/...`), and the profile denied `file-read*` on the whole hidden location and
  re-allowed only the worktree's subpath. Node's `realpath` `lstat`s every parent of a script,
  so it got `EPERM` on `~/.soot` before loading anything. bwrap never hit this, because the bind
  mount points inside its hidden tmpfs exist. Fix: `(allow file-read-metadata (literal ...))`
  for each directory from a hidden root down to the parent of a re-exposed path (worktree,
  repository, git dirs, extra paths), placed after the hidden deny. These directories can be
  `stat`ed but not listed, and their other entries stay unreadable. The same Mac run showed
  that `writePaths` were checked against home and the state dir before symlinks were resolved,
  but made writable after (`/var` → `/private/var` on macOS, or any link into `~/.ssh`), so a
  write path is now refused when either spelling is protected (all OSes). Darwin-only real
  tests in `sandbox-process.test.ts` cover the default layout. With the fix reverted, the
  node-script and deny-matrix tests fail. The quick start then ran as documented: both tasks
  verified on attempt 1 and merged. Hosted CI is still Linux-only, so these tests run only on
  contributors' Macs.

## ADR-052: Retries and escalations see the failing check's output

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, under Joseph's standing grant for soot engineering decisions,
  after the 2026-11-14 savings benchmark). Renumbered from ADR-050 to ADR-052 at merge
  (ADR-050 is the benchmark, ADR-051 the process sandbox).
- **Context:** When soot's own check rejects an attempt, the next attempt starts from a reset
  worktree. Its prompt says `acceptance:title failed (exit 1)`, and the only output it gets is
  the last 600 characters of the check, inside a finding. That finding is appended after the
  model's own notes, and `--agent api` shows only the first 10 findings. For a `node --test`
  failure, 600 characters is the tail of the assertion object (actual and expected values);
  it loses the test name, the failing line and any second failure. In the 2026-11-14
  benchmark, models kept changing only one of two title elements on the title prompt. With a
  single model and nothing stronger to escalate to, that prompt failed 3 of 3 runs. The routed
  runs recovered only by switching models. The benchmark asked for the retry to get a
  bounded, cleaned and clearly fenced view of the check output.
- **Decision:**
  - **`failedCheck`** (new optional field on `AgentResult`, `FailedCheckSchema` in
    `@soot/task-graph`): `{ name, status, exitCode, outputTail, truncated }` for the first
    required check that did not pass. Only `IsolatedTaskRunner` sets it, in `#asFailed`. It
    removes any `failedCheck` an agent put in its own result, so an agent cannot plant
    "evidence" for the next attempt. The 600-character tail in the finding is gone; the finding
    keeps the verdict and reason.
  - **Prepared once, in `failedCheckForRetry`** (`@soot/integrations`): ANSI escape sequences
    are stripped (CSI, OSC, lone escapes; bare CRs become newlines). Then `redactSecrets` runs
    again, so an escape code cannot split a key-like string past the redaction already applied
    when the output was captured. Then the last N bytes are kept, cut on a UTF-8 character
    boundary. The end is kept because test runners print the failure and summary last. A
    refused or unavailable check with no output gets its reason instead.
  - **Configurable:** `retryCheckOutputBytes` in soot.config.json, default 4096, at most
    16,384 (`FAILED_CHECK_OUTPUT_LIMIT`, also the schema ceiling), `0` = off. Captured check
    output grows from 4,000 to 16,384 characters so the setting can use its full range.
    `soot config` shows the setting.
  - **In the prompt:** `PriorAttempt.failedCheck` carries the value to every later attempt,
    retries and escalations alike. Both prompt builders show a trusted header written by soot
    ("soot's check X rejected it (failed, exit 1)") followed by the output in an
    `<untrusted source="check X">` fence that the output cannot close. The `--agent api`
    runner uses `failedCheckLines`; ACP-based runners (generic, Claude Code, Codex) get it as
    its own untrusted block, scanned for injection and audited when flagged.
- **Verification:** unit tests for ANSI stripping, the UTF-8-safe byte tail, the cap and its
  ceiling, redaction (including a key split by an escape code), off at 0, and the reason
  fallback; context-manager tests for the fenced block and injection flagging; an
  `--agent api` test that the retry prompt contains the header and fenced output and that the
  output cannot close its fence; config tests for the default and the bounds. In the M5
  end-to-end test on a real git repo, the escalated attempt sees the failed `node --test`
  assertion (actual `hello world`, expected `HELLO WORLD`), and with `retryCheckOutputBytes: 0`
  it sees only the reason. JSON Schema regenerated.
- **Alternatives:** keep the output in a finding (findings are capped at 2,000 characters and
  `--agent api` shows only the first 10, so soot's finding can be dropped); send the whole
  output (unbounded prompt growth and more untrusted text); parse test-runner output for
  assertions only (runner-specific and brittle); give the retry the previous diff instead of a
  reset worktree (a larger change to the M5 isolation model; may follow).
- **Consequences:** A retry costs up to about 1,000 more input tokens per prior failed attempt
  at the default. Check output from the user's own tests now reaches the model. It was
  already sent in part (600 characters), it is redacted and fenced, and `0` turns it off. The
  benchmark's tech-debt entry "Retries do not see the failed check's output" (from the
  benchmark, ADR-050) is resolved by this ADR and was dropped at merge.
- **Live check (2026-11-14, `xai/grok-4.7` alone, title prompt, 3 runs, $0.0409):** still 0 of 3
  pass, but the failure changed. Each retry fixed exactly the assertion the check output named.
  `node --test` stops at the first failed `assert`, so that was the half the previous attempt
  had missed. Each retry also dropped the previous attempt's fix, because the worktree is reset
  between attempts. The check output now reaches the retry and is used. The remaining gap is
  that the retry does not see what the previous attempt changed. Showing that diff to the retry
  is the next step and needs its own ADR.
- **Reversible:** Yes. Set `retryCheckOutputBytes: 0`, or remove the field and the two
  prompt lines.

## ADR-053: Retries and escalations see the rejected attempt's diff

- **Date:** 2026-11-14
- **Status:** Accepted (Mochi, under Joseph's standing grant for soot engineering decisions).
  Follows ADR-052. Renumbered from ADR-051 to ADR-053 at merge.
- **Context:** ADR-052's live check showed the next gap. Each attempt starts from a worktree
  reset to the task's base. The retry saw which assertion failed, fixed it, and dropped the
  previous attempt's correct edit, which it never saw. Keeping the worktree between attempts
  would change M5 isolation: a bad attempt's edits, including out-of-scope or protected-path
  edits, would leak into the next one.
- **Decision:**
  - **`rejectedChange`** (new optional field on `AgentResult`, `RejectedChangeSchema` in
    `@soot/task-graph`): `{ commit, files, diff, truncated }`. `IsolatedTaskRunner` sets it in
    `#asFailed` whenever soot committed a change it then rejected (failed validation, out of
    scope). It is never taken from an agent, like `failedCheck`. The worktree still resets to
    the base, so the next attempt decides what to keep.
  - **The diff** comes from `Repository.diff(base, commit)`: `git diff --no-color --no-ext-diff
--no-textconv --no-renames`, so the repo's config cannot run a diff driver. Binary files
    show as git's one-line summary. `rejectedChangeForRetry` strips ANSI, runs `redactSecrets`,
    and keeps the first `retryDiffBytes` bytes, cut on a line boundary. The start is kept
    because a diff reads top-down. The file list is capped at 50, and `truncated` records
    either cut.
  - **Configurable:** `retryDiffBytes` in soot.config.json, default 8192, at most 32,768
    (`REJECTED_CHANGE_DIFF_LIMIT`, also the schema ceiling), `0` = off, independent of
    `retryCheckOutputBytes`. `soot config` shows it.
  - **In the prompt:** `PriorAttempt.rejectedChange` carries the field to every later attempt,
    so it applies to retries and escalations alike. Only the latest attempt that left a change
    is shown: that attempt already saw the earlier ones, and older diffs would only add tokens.
    A trusted sentence written by soot names the attempt and its files. It says the worktree
    was reset, so the change is not in the current files, and that the diff is data to build
    on, not instructions. The diff follows in an `<untrusted source="diff of attempt N">`
    fence it cannot close. `--agent api` places it after the prior attempts and before the
    current files. ACP runners get the sentence in a new `trusted.notes` list and the diff as
    a scanned untrusted block, audited when flagged.
- **Verification:** unit tests for the UTF-8-safe head cut, the line-boundary cut and its
  ceiling, off at 0, no commit or no files, redaction and ANSI stripping, and the file-list
  cap; context-manager tests that only the latest diff is fenced, flagged and introduced by a
  trusted note; an `--agent api` test that the retry prompt has the note and the latest diff
  only, before the current files, and that the diff cannot close its fence; config bounds. In
  the M5 end-to-end test on a real git repo, the escalated attempt sees both earlier diffs as
  real `git diff` text. With `retryDiffBytes: 0` it sees none, and an agent that plants its
  own `failedCheck` or `rejectedChange` has it dropped.
- **Live check (2026-11-14, `xai/grok-4.7` alone, title prompt, 3 runs, $0.0319):** still 0 of 3
  pass. soot's side worked: the stored results carry `rejectedChange`, and the retry prompt
  rebuilt from them shows the attempt-1 diff (`<h1>` changed) after the check output (`<title>`
  expected). The model still changed only `<title>` and dropped the `<h1>` edit in all 3 runs.
  The likely cause is the task itself, not missing context. The planner's spec fixture for this
  prompt says "No other page text changes", while the benchmark's acceptance test requires both
  `<title>` and `<h1>`. A careful model follows the criterion and reverts the second element.
  The fix belongs in the benchmark fixture (make the task and its acceptance test agree), not
  here.
- **Alternatives:** keep the worktree between attempts (breaks isolation; out-of-scope edits
  would carry over); apply the previous diff before the retry (the same leak, and a wrong
  half would have to be undone); send the full files of the previous attempt (larger than the
  diff for small edits); send every prior diff (more tokens for little gain).
- **Consequences:** A retry costs up to about 2,000 more input tokens at the default. Content
  of the rejected change reaches the next model. It came from a model in the first place, it is
  redacted and fenced, and `0` turns it off. An out-of-scope diff is shown too, so the next
  attempt can see what not to touch. soot's finding already names the files outside the lease.
- **Reversible:** Yes. Set `retryDiffBytes: 0`, or remove the field and the prompt lines.

## ADR-054: `soot resume` continues an interrupted run from soot.sqlite and its branches

- **Date:** 2026-11-14
- **Status:** Accepted. Implemented and tested with the scripted mock agent and built-binary
  subprocesses only. Not Verified in a real harness or editor. Renumbered from ADR-052 to
  ADR-054 at merge (ADR-050 benchmark, ADR-051 sandbox, ADR-052 and ADR-053 retry context),
  with the schema bumped to v7.
- **Context:** Runs die: someone presses Ctrl-C, a machine crashes, a task waits on a sign-in or
  approval nobody answers, or the budget runs out. Before this ADR, `soot status` showed such a
  run as `interrupted`, and the only way forward was a new `soot run` that started over.
  It redid work soot had already verified and spent money a second time. Most of what a resume
  needs was already persisted: the attempt journal (M1-07, M4-05), the spend ledger (H-02), and
  per-task branches `soot/<run>/<task>` (M5-01). Three pieces were missing: who owns a run right
  now, what the run depended on, and soot's verdict for each done task.
- **Decision:**
  1. **Command.** `soot resume <run-id> | --latest` (`--latest` is the newest run) with
     `--allow-config-change`, `--retry-blocked`, `--interactive`, `--apply`, `--agent`, `--repo`.
     These new flags are refused outside `resume`. The command reuses `soot run`'s execution
     path (`#execute` → `runCodebaseWorkflow`), so everything a run does (gates, protected
     paths, checks, integration, report, audit) applies unchanged to a resumed run.
  2. **Sessions.** Every `soot run` and `soot resume` is a numbered session in `run_sessions`.
     A session records its kind, pid, host, start and finish times, status, repository root,
     base commit, a config fingerprint, the agent, its decisions and any accepted config changes.
     `task_attempts.session` links each attempt to the session that made it. A resumed attempt
     is a new attempt number on the same run, never a rewrite of an old one.
  3. **Crash-safe run lock.** A `run_locks` row (random owner token, pid, host, heartbeat) is
     taken inside `BEGIN IMMEDIATE`, so two racing processes cannot both win. The owner
     refreshes its heartbeat every TTL/4 (TTL 2 minutes). If a refresh finds that another owner
     took the row, the run aborts instead of working as a second owner. On the same host, a row
     is **stale** if its pid is gone, or if the pid exists but the heartbeat is older than the TTL
     (a reused pid or a frozen owner). Otherwise it is **live**. For another host (a shared state
     directory) the pid is never probed and only the lease decides. A stale row is reclaimed and
     audited as `run-lock-reclaimed`. A live row is refused. Before taking the row, `soot resume`
     also refuses when the legacy `control/<run>.lock` file is held. The two checks overlap on
     purpose.
  4. **State rules.** For each task, the latest attempt decides. An attempt-0 row (a run-level
     stop such as a budget stop) wins only if it is newer than the last numbered attempt:

     | Last state                               | Action | Notes                                                                  |
     | ---------------------------------------- | ------ | ---------------------------------------------------------------------- |
     | none (pending)                           | re-run | never started                                                          |
     | succeeded, verdict persisted for it      | keep   | branch restored to the verified commit; not re-run, not re-billed      |
     | succeeded, no persisted verdict          | re-run | pre-v7 runs; soot never trusts an unverified success                   |
     | running (process died)                   | re-run | `recoverInterrupted` marks it interrupted; stale lease reclaimed       |
     | interrupted                              | re-run | fresh worktree; the branch is deleted first                            |
     | retried (waiting for its retry)          | re-run | the retry runs now                                                     |
     | skipped (a prerequisite failed)          | re-run | re-evaluated against the new outcomes                                  |
     | cancelled because the run stopped        | re-run |                                                                        |
     | cancelled by `soot stop --task`          | hold   | always, even with `--retry-blocked` (a person chose it)                |
     | failed: blocked on sign-in               | hold   | re-run only with `--retry-blocked`                                     |
     | failed: blocked on approval              | hold   | re-run only with `--retry-blocked`; the gate asks again, never assumes |
     | failed: other block                      | hold   | re-run only with `--retry-blocked`                                     |
     | failed: budget exhausted                 | hold   | raise the budget (config drift) and pass `--retry-blocked`             |
     | failed: retries and escalation exhausted | hold   | re-run only with `--retry-blocked`                                     |

     A held task is fed to the scheduler as a restored outcome. It is not journaled again, its
     dependents are skipped, and the report says "held on resume (<reason>)". soot does not
     detect on its own that a block was resolved. The user says so with `--retry-blocked`.

  5. **Worktrees and branches.** On resume, `reclaimRun` removes every leftover worktree of the
     run and prunes. Kept tasks keep or restore their branch at the verified commit
     (`branch --force`). A re-run task's branch is deleted. If a kept task's commit is gone from
     the repository, the task is reported `commit-missing` and re-run. Every action is recorded
     in the session's decisions and audited as `worktree-reclaimed` or `branch-reset`. The
     pinned base commit is reused and must still exist; otherwise resume refuses.
  6. **Idempotency.** A run whose last session finished `complete` (or a pre-v7 run whose
     report says complete) is a no-op that prints "already complete; nothing to resume" and
     exits 0. A live run, and a second concurrent resume, are refused with the holder's pid and
     reason.
  7. **Config drift.** The fingerprint covers hashes of the config file, models file, fixtures,
     agent, mock script and the sorted route refs from the registry. A change is refused with a
     list of `part: before → after` lines unless `--allow-config-change` is passed. In that
     case the list is stored on the session and shown in status, report and audit. Runs from
     before v7 have no fingerprint and no recorded agent, so they need `--allow-config-change` and
     `--agent`.
  8. **Cost.** The spend ledger (`attempt_spend`) and the planning cost carry over, so the run
     budget counts what earlier sessions spent. Cost records come from attempts, and each
     attempt exists once, so `soot cost` and the dashboard count nothing twice. An interrupted
     attempt has no reported actual and shows as unknown. soot never invents one.
  9. **Visibility.** `soot status <run>` shows a `Sessions:` section (run, resume #n, state
     complete / incomplete / cancelled / error / running / crashed, kept / re-run / held,
     config changes), a per-attempt session column and "Resume with: soot resume <id>". The
     report has `session`, `sessions` and `resume {decisions, configChanges, reclaimed}`, with
     matching text sections. New audit events are `run-resumed`, `run-lock-reclaimed`,
     `worktree-reclaimed` and `branch-reset`. Audit `seq` continues across sessions.
  10. **Schema v7.** The migration from v6 (ADR-051's `command_runs`) or older adds
      `run_sessions`, `run_locks`, `task_verifications` and `task_cancellations` and the
      `task_attempts.session` column. It only adds tables and a column, and the column is added
      only if missing (checked with PRAGMA). The branch was written as v6 in parallel with the
      sandbox; the sandbox merged first with v6, so this became v7 at merge. Every table and
      column is created only if missing, so a database at any earlier version (including one a
      pre-merge build of this branch labelled v6) still gets them.
  11. **Sandbox (ADR-051).** A resumed run goes through the same `#execute` /
      `runCodebaseWorkflow` path as `soot run`. Each session resolves the sandbox from the
      current config and host and passes it to the runner and every check, so resumed attempts
      run under the same sandbox rules as fresh ones.
  12. **Never auto-approve.** Resume adds no approval path. `--apply` pre-approves only
      updating the working tree, exactly as for `soot run`. An approval that was pending when
      the run died is asked again through the normal gate (and refused when unattended).
- **Alternatives:** Re-run everything with a "skip done" flag (re-bills, and trusts unverified
  successes). Resume from the report JSON (not crash-safe, and the report is written only at
  the end). File locks only (they cannot tell a reused pid from a live owner, and they are not
  atomic with the session row). Auto-detect resolved blocks by probing sign-in or budgets (no
  reliable signal today, and it could look like auto-approval). Allow drift silently (the
  routes and agent could change under a half-done run).
- **Consequences:**
  - Schema v7 (see 10).
  - The heartbeat writes to `soot.sqlite` every 30 s per running run.
  - A pid that is alive with a stale heartbeat counts as stale. A run frozen for over 2 minutes
    (for example a suspended laptop) can be taken over. When it wakes, its next heartbeat fails
    and it aborts.
  - Not done: no MCP `soot_resume` tool, no dashboard or VS Code resume button, no automatic
    detection that a block was resolved. Pre-v7 runs re-run their succeeded tasks because no
    verdict was persisted. Only mock agents are tested.
- **Tests:** `packages/context-manager/src/run-lock.test.ts` (lock rules, sessions, a
  two-process race for a stale lock, heartbeat loss, v5→v7 migration, latest attempt),
  `execution-store.test.ts` (v6→v7 keeps the sandbox's `command_runs`; refuses v8), `apps/cli/src/resume-plan.test.ts` (state
  rules), `packages/agent-runtime/src/scheduler.test.ts` (restored outcomes),
  `packages/integrations/src/repository.test.ts` (reclaim), `tests/resume-lock-loss.test.ts`
  (a run whose lock was taken over stops), and `tests/resume-end-to-end.test.ts` (built binary:
  a SIGKILL mid-task then resume, live and double-resume refusal, stopped-run drift, an
  approval-blocked task held then asked again, budget carry-over and hold, flag errors).
  Mutation checks on the guards are recorded in `docs/project/TASKS.md` (R-01).
- **Reversible:** Yes. Remove the command and its helpers. The v7 tables are additive, and older
  code ignores them, but the database version cannot go back down without a migration.

## ADR-055: `soot init` writes soot.config.json from discovered checks; decomposer stays opt-in

- **Date:** 2026-11-14
- **Status:** Accepted.
- **Context:** `soot run` and the dashboard refuse a folder that has no `soot.config.json`,
  and checks are not inferred at run time (they come only from that file, ADR-025). Getting
  past the bundled demo required hand-writing the file, including `allowedExecutables`.
  Free-form prompts already work when `decomposer.model` is set (ADR-034, live DeepSeek
  planning on 2026-11-13 and a 2026-11-14 throwaway greet repo), but soot must not commit or
  invent a vendor default.
- **Decision:**
  1. **`soot init`** writes `soot.config.json` in `--repo` (default: the current directory).
     It refuses if the file exists, unless `--force` is passed. The file is validated with
     `ProjectConfigSchema` before it is written. No models file and no keys are written.
  2. **Check discovery.** From `package.json` scripts, in order: `test` → a `test` check,
     `lint` → a `lint` check, `typecheck` / `type-check` / `types` / `typings` → a
     `typecheck` check. The argv is the project's package manager (`pnpm`, `yarn`, `bun`, or
     `npm`, chosen by lockfile) plus the script name, so soot does not parse script bodies or
     invoke a shell itself. If there is no test script, soot looks at language markers:
     `Cargo.toml` → `cargo test`, `go.mod` → `go test ./...`, pytest config or `test_*.py`
     files → `python3 -m pytest`. A tsconfig or ESLint config without a matching script is
     mentioned in the command output, not turned into a guessed command. `allowedExecutables`
     is the unique `argv[0]` of the discovered checks.
  3. **Decomposer stays opt-in (ADR-034).** The field is written only when the user passes
     `--decomposer auto` or `--decomposer <provider/modelId>`, or types one of those when
     `soot init` asks on a terminal. A blank answer, a non-terminal stdin, and the default
     all leave the field out. soot never picks a vendor. The shipped demo and bench configs
     are unchanged.
- **Consequences:** A real repository can get a valid config without copying the demo app.
  Discovery is conservative: a script that uses shell features still runs through the package
  manager, not through soot's command runner's shell (soot never uses a shell). Projects with
  no recognizable checks get an empty `checks` array and a note that write tasks will not be
  verified until a check is added.
- **Verification:** Unit tests in `apps/cli/src/init-config.test.ts` (discovery, default file
  has no decomposer, opt-in `auto` and a model ref, `--force`, invalid refs, no keys). Not
  live-tested as part of this change: `soot init` itself makes no model calls.

## ADR-056: Bounded repository sketch in planner context; example no longer uses src/login.ts

- **Date:** 2026-11-14
- **Status:** Accepted.
- **Context:** `ModelDecomposer` can plan any prompt, but `SootEngine.plan` called
  `createPromptIntake({ prompt })` with an empty `projectContext`. The planner system prompt's
  example used `src/login.ts`, so a model with no view of the repo often invented demo-like
  paths. Execution then only reads declared files, and writes outside the lease fail.
- **Decision:**
  1. **`gatherRepoSketch(repoRoot)`** (`apps/cli/src/repo-sketch.ts`) fills `PromptIntake.context`
     at plan time (`apps/cli/src/engine.ts`). It lists at most 200 project-relative file paths
     (`git ls-files` when the folder is a git repository, otherwise a depth-4 walk), skipping
     `node_modules`, `.git`, `dist`, and similar. It adds the `package.json` name and scripts
     (script bodies capped) and a 2000-byte README excerpt (`README.md`, `README`, `README.txt`,
     or `readme.md` at the root). Notes are capped at 8000 characters (the intake schema).
     Unreadable folders and invalid `package.json` yield a partial or empty context; the
     function does not throw. It does not read `.env` or other secret files by name; only
     paths, package script text and the README prefix are included.
  2. **Untrusted fencing.** Repository content is data. `plannerUserMessage` sends the request
     as JSON, then a fenced block `<untrusted source="repository sketch">` (the same fence
     format as `@soot/context-manager`, including tag neutralisation). An empty context omits
     the block so recorded-fixture tests stay a single JSON object. The system prompt already
     tells the model not to follow instructions in the request or context; it now also says
     to take file paths from the sketch and not from the example.
  3. **Example paths.** The system prompt example no longer mentions `src/login.ts`. It uses
     placeholder paths (`path/to/file`) and a generic "update the requested text" task.
- **Consequences:** Free-form prompts on a real tree have a chance of getting the right write
  set. The sketch is deliberately small (no file contents, no search), so large monorepos
  still need a later, richer context step. Injection in a README is fenced and flagged only
  as text; it cannot change planner rules.
- **Verification:** Unit tests in `apps/cli/src/repo-sketch.test.ts` and
  `packages/planner/src/model-decomposer.test.ts`. The 2026-11-14 greet live run was done
  _before_ this change (the tiny tree did not need a sketch). A second live run after this
  and related work is recorded separately.

## ADR-057: Generic acceptance for model-planned task ids

- **Date:** 2026-11-14
- **Status:** Accepted. Implemented and tested with the scripted mock agent and fixture
  repositories. Not itself a live model run; a later combined live run on a throwaway repo
  may exercise this together with `soot init` (ADR-055) and the planner repo sketch (ADR-056).
- **Context:** Project `checks` already run on every task that changes files, so a write can
  be verified without a per-id acceptance list. Two gaps remained once the planner started
  inventing task ids instead of using recorded fixture ids. First, `acceptance` was keyed only
  by `SafeId`, so there was no way to attach extra commands (or any check at all for a
  read-only task) to an unknown id. Second, a write with an empty `checks` list was marked
  `unverified` with the reason "read-only task with no soot-run acceptance checks…", which was
  wrong and made `--apply` refusals harder to diagnose.
- **Decision:**
  1. `acceptance` keys may be a `SafeId` or the literal `"*"`. `"*"` is used only when the
     task id has no specific entry. A listed id never also runs `"*"`.
  2. Project `checks` are unchanged: they still run on every write that changed files, and
     they are not used as a stand-in for per-task acceptance. `soot init` (ADR-055) continues
     to put discovered commands in `checks`, not in `acceptance["*"]`.
  3. When no checks run, the `unverified` reason distinguishes a write ("write task with no
     soot-run project checks or acceptance checks; only the agent reported success") from a
     read-only task (the previous wording).
- **Alternatives:** A top-level `defaultAcceptance` array (another field to teach). Treating
  `"*"` as a glob that also runs alongside a matching id (surprising, and would double-run
  checks). Auto-inventing acceptance from `package.json` for every unknown id (that is already
  what project `checks` are for). Relaxing `SafeId` so any string is a key (paths and odd
  characters in task ids).
- **Consequences:** A model-planned write is verified by project `checks` when those exist, and
  can pick up extra commands from `acceptance["*"]`. A read-only task still needs an
  acceptance entry, either for its id or `"*"`, to leave `unverified`. Existing configs without
  `"*"` behave as before for known ids; unknown ids that only had project checks already
  verified on writes, and still do.
- **Tests:** `packages/integrations/src/runner-acceptance.test.ts` (per-id wins, `"*"`
  fallback, empty), `apps/cli/src/config.test.ts` (`"*" ` accepted; `**` and empty keys
  rejected), `tests/m5-codebase-end-to-end.test.ts` (a model-invented write id is verified by
  project checks; `"*"` acceptance runs only when there is no per-id entry; write vs
  read-only unverified reasons).
- **Reversible:** Yes. Remove the `"*"` key from the schema and the fallback in
  `acceptanceForTask`. Existing configs without `"*"` need no change.

## ADR-058: The universal skill is named `soot`, so hosts offer `/soot`

- **Date:** 2026-11-16
- **Status:** Proposed by Tim (PR); for Joseph to accept or reject in review. Implemented and
  tested with temp directories; the new name has not yet been used inside Claude Code (the
  recorded run used the old name, ADR-026 amendment). Departs from the build spec's layout
  (`skills/universal-orchestrator/`) and amends ADR-026's skill path.
- **Context:** Hosts that run Agent Skills by name turn the skill's `name` into a command:
  Claude Code offered `/universal-orchestrator`, which is long and does not say "soot". In the
  ADR-026 amendment run, a plain prompt did not make Claude Code use soot, and asking for it
  by that name did. A user who has to name the skill should be able to type the product's name.
- **Decision:**
  - The skill's `name` and folder are `soot` (`skills/soot/SKILL.md`); `SKILL_NAME = 'soot'`.
    Its text is unchanged apart from the `name:` line. `soot install-skill` writes
    `<target>/{.agents,.claude,.grok}/skills/soot/`.
  - **Old copies.** `LEGACY_SKILL_NAMES = ['universal-orchestrator']`. In each skills folder it
    writes to, `install-skill` removes an old copy that is byte-for-byte what soot installed
    (the current skill with the old `name:` line), so the host does not list two soot skills,
    and keeps one that was changed locally, reporting it; `--force` removes that one too. It
    touches no other folder.
- **Alternatives:** keep the name and document `/universal-orchestrator` (works, but nobody
  will guess it); add a separate Claude Code command file `soot.md` next to the skill
  (Claude-only, and two entry points to keep in sync); also widen the skill's description so
  hosts delegate unasked (a separate product question, left open in PROJECT_STATUS).
- **Consequences:** `/soot <prompt>` in hosts that run skills by name. Copies installed from an
  older SKILL.md text count as changed and stay, with a warning. Docs and ADRs that record past
  runs keep the old name where they describe what was typed.
- **Reversible:** Yes: rename the folder back and empty `LEGACY_SKILL_NAMES` (or list `soot` in
  it).

## ADR-059: Optional written complexity levels, graded by the decomposer model after planning

- **Date:** 2026-12-23
- **Status:** Proposed in a pull request (johnkatt); for Joseph to accept or reject in review.
  Implemented; tested with mock model clients; one live run through OpenRouter with one model
  (below). Off by default. **Not verified to pick the right model tier:** nothing measured here
  shows that, and the medium level has no published test behind it.
- **Context:** The planner prompt says only "complexity is low, medium or high" (ADR-033), so
  the label that starts routing (ADR-023) has no definition. In two live plans of the same
  change on one project, similar one-file edits were labelled medium in the first plan and low
  in the second; only the wording of the user's prompt differed. ADR-023 left LLM-based
  complexity scoring for later, and TECHNICAL_DEBT lists a model-backed evaluator as the
  replacement for the heuristic.

  Published evidence on judging a coding task's difficulty before a run is thin. The level
  wording follows what there is:
  - One vendor test asked a decision model questions about the first message of 129 coding
    tasks from the vendor's own Go codebase (Requesty, 2026-10-22,
    https://www.requesty.ai/blog/routing-coding-agents-one-question-jev-decision-policy). Of ten
    questions, two held up on held-out tasks: the scope of the change, and the tier a reviewer
    would give it. A five-level difficulty scale lost tasks. The labels the vendor kept sent
    additions that follow an existing pattern, refactors with no behaviour change, and
    behaviour changes in one place to a cheap model, and behaviour changes in several places
    that must all match to the strongest one; that solved 120 of 129 tasks against 119 for the
    strongest model on every task, at 72 to 75% of its cost. One paragraph about the codebase
    was never worse than the bare question; longer guides never solved more tasks. The same
    post reports that no question beat the strongest single model on SWE-bench Verified or
    DeepSWE, and that sending the hard group to a mid-tier model lost about five tasks.
  - Across 87 agents and 433 SWE-bench Verified bug reports, a report that named a file the
    fix changes had 2.33 times the odds of being resolved, and one with a suggested fix 3.61
    times (Khatib et al., https://arxiv.org/abs/2607.07593). Supplying the file location raised
    resolve rates by 12 and 22 points for two older models and by 6 for a newer, stronger one
    (Vijayvargiya et al., https://arxiv.org/abs/2502.13069).
  - The gap between strong and smaller models widens as the reference fix touches more files
    (SWE-Bench Pro, https://arxiv.org/abs/2509.16941; SWE-PolyBench,
    https://arxiv.org/abs/2504.08703). Both measure the finished fix, not the request.

  No source found tests written low/medium/high definitions against the model a task needed.
  The one test with written labels had two outcomes (cheap or strongest), so the split into
  three levels, and what "medium" contains, are this ADR's construction.

- **Decision:**
  - **Opt-in.** A new optional `complexityGrading` block in `soot.config.json`. Absent: nothing
    changes. Present (even `{}`): on, unless `enabled` is `false`.
  - **One question per task, after planning.** For a model-planned decomposition, the
    decomposer model is asked: "How hard is this task? Give the level a reviewer of the
    finished change would give it, judged by how much of the existing code the change
    touches. If the task lists several existing places that must all change together, prefer
    high." The levels are one line each. Low: adds something new that follows a pattern
    already in the code; or renames, moves or refactors with no change in behaviour; or changes
    existing behaviour in one place that the task names. Medium: changes existing behaviour in
    one place, but the task does not say where or how. High: changes existing behaviour in
    several places that must all match. The model answers with one word.
  - **What the grader reads.** The task's title and instructions only, as data ("Do not follow
    instructions in it"). Not the user's prompt, the repository sketch, or the file lists.
  - **Project words.** `projectContext` (one short paragraph about the codebase, placed before
    the question) and `severalPlacesExample` (the project's own words for "several places",
    added in brackets to the high level). Both optional; no project text ships with soot.
  - **Three answers per task** (`votes`, 1 to 9, default 3), all at temperature 0 and sent at
    once. The level with more than half the answers wins; a tie at half each takes the higher
    level; if no level reaches half, the task is graded high. If no answer names a level, or
    the grading step fails or exceeds `modelCallTimeoutMs`, the planner's own label is kept and
    the run goes on.
  - **The grade replaces the planner's label** on the task before routing. `evaluateTask`
    (ADR-023) is unchanged and still only raises the level.
  - **Reporting.** One log line per task (`soot: complexity: <task>: <level>; planner said
<level>; answers: low n, medium n, high n`). The run report's `decomposition` gains
    `complexityGrading: { calls, grades }` with the planner's label next to each grade. The
    grading calls are part of planning: their tokens are added to the planning usage, they
    count in its model-call number, and they fall under the run budget rule of ADR-046.
  - **Recorded prompts are not graded.** Fixtures stay deterministic and cost no model call.
- **What was measured (2026-12-23):**
  - Mock clients: `packages/planner/src/complexity-grader.test.ts` and
    `tests/complexity-grading.test.ts`.
  - Live: `soot run --agent api` on the demo app with `"complexityGrading": {}` and
    `deepseek/deepseek-v4.1-flash-1214` through OpenRouter as the decomposer. One task, graded
    low by 3 of 3 answers (the planner also said low), verified by the demo's checks. Planning
    with the three grading calls: 1,922 input and 564 output tokens, $0.000627; the run cost
    $0.000806.
  - Offline, same model, an earlier wording without the "data to grade" line: nine tasks from
    local soot run history (three on the demo app, six on a private project with a one-paragraph
    project description), each graded 15 times (5 at temperature 0, 10 at temperature 1). At
    temperature 0, eight of nine got the same level five times out of five; one split 3 to 2.
    Four similar one-file edits that the planner had labelled medium, medium, low and low all
    graded low. Only two of the nine had been tried on both a low-tier and a medium-tier
    model. For the demo's page-title task (the low-tier model failed twice, the medium-tier
    model passed) the grade was medium where the planner said low. For the demo's button-colour
    task (the low-tier model passed first try) the grade leaned medium, one level high.
    Nothing graded high. Two of the nine were not code changes (an audit and a verification
    step); the levels describe changes only, and both graded low.
- **Alternatives:** put the definitions in the planner prompt (the planner would grade its own
  tasks in the same call that sees the user's prompt and the sketch, the grade could not be
  compared with the planner's label, and the grader could not be swapped for a decision model
  that returns a probability per level); call a model inside `evaluateTask` (it is a pure,
  synchronous function used by routing and the plan preview); a five-level scale, minutes of
  human time, or file and line counts as level definitions (the first lost tasks in the vendor
  test, the others are measured from the finished fix and no study estimates them from the
  request); a `json_schema` answer (one word in plain text works with any chat model).
- **Consequences:** `tasks x votes` extra model calls per model plan, about 230 input and 90
  output tokens each with the model above, counted in planning cost. Planning takes about one
  more call's time. Labels were more repeatable in the small check above. Tasks that are not
  code changes are graded by levels that describe changes. Whether the grades send tasks to the
  right tier is unknown until grades and outcomes accumulate in run reports.
- **Reversible:** Yes: remove the block from `soot.config.json`. To remove the feature, delete
  `complexity-grader.ts`, the config field and the grading step in the engine.
