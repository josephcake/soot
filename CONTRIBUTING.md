# Contributing

Thanks for your interest in soot. Milestones 0, 1, 3, 4, and 5 are complete.
Milestone 2 (providers), Milestone 6 (universal skill and CLI), and Milestone 7
(IDE extensions) are in progress. Open issues list concrete work you can pick
up, including ones labelled `good first issue`.

## Ground rules

- **Truth over optimism.** Do not mark work complete because code exists. A task
  is `Implemented` when code lands and `Verified` only after its acceptance
  criteria are checked with real runs. Update
  `docs/project/PROJECT_STATUS.md` / `docs/project/TASKS.md` with actual results.
- **No fake integrations.** Never claim provider, harness, or IDE support that
  is not tested. Stubs must say they are stubs.
- **Never commit secrets.** Only `.env.example` is tracked. Tests must not call
  paid APIs; use mocked providers unless a test is explicitly opt-in with your
  own keys. Never paste API keys, `.env` files, or tokens into issues or pull
  requests.
- **Stay in scope.** Out-of-milestone ideas go in
  `docs/project/FUTURE_FEATURES.md`, not in code.
- **Record decisions.** Foundational changes need an entry in
  `docs/decisions/DECISIONS.md`.

## Setup

```sh
nvm use            # Node from .nvmrc (24 LTS or newer is supported)
pnpm install
pnpm run ci        # the same checks GitHub Actions runs
```

Individual steps: `pnpm run typecheck`, `lint`, `format:check`, `test`, and
`build`. Package conventions and the toolchain are in
[`docs/guides/development.md`](docs/guides/development.md).

## Picking work

1. Browse [open issues](https://github.com/josephcake/soot/issues), especially
   those labelled [`good first issue`](https://github.com/josephcake/soot/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
   or `help wanted`.
2. Skip an issue that already has an open pull request or an assignee.
3. Comment on the issue if you plan to work on it, then open a pull request.

Current milestone work and dependencies also live in
[`docs/project/TASKS.md`](docs/project/TASKS.md) and
[`docs/project/ROADMAP.md`](docs/project/ROADMAP.md).

## Workflow

1. Branch off the latest `main`.
2. Make the change in the relevant package with tests next to the code
   (`src/**/*.test.ts`) or under `tests/` for cross-package behaviour.
3. Run `pnpm run ci` and make sure it passes.
4. Update tracking files and docs that your change affects.
5. Use clear, conventional commit subjects (`feat(core): …`, `docs: …`,
   `chore: …`).
6. Open a pull request. Mention `Closes #<issue>` when it fixes an issue.

Security reports go through [`SECURITY.md`](SECURITY.md), not a public issue.
Conduct reports follow [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

By contributing, you agree that your contributions are licensed under the MIT
license.
