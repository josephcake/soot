import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { forbiddenAgentArg } from '@soot/harness-adapters';
import {
  DEFAULT_SANDBOX_SETTINGS,
  SANDBOX_MODES,
  SECRET_ENV_NAME,
  protectedWriteReason,
  type SandboxSettings,
} from '@soot/agent-runtime';
import type { CheckCommand, CommandPolicy } from '@soot/integrations';
import { z } from 'zod';

/*
 * Project configuration (`soot.config.json`, committed in the repository). It is the ONLY
 * source of check commands (agents never supply commands, ADR-025), so it is protected from
 * task edits automatically.
 */

export const CONFIG_FILE = 'soot.config.json';

const SafeId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/);

const CheckSchema = z
  .object({
    name: z.string().min(1),
    kind: z.enum(['test', 'typecheck', 'lint', 'acceptance']),
    argv: z.array(z.string().min(1)).min(1),
    timeoutMs: z.number().int().positive().optional(),
    required: z.boolean().optional(),
  })
  .strict();

const RelativePath = z
  .string()
  .min(1)
  .refine((p) => !isAbsolute(p) && !p.split(/[\\/]/).includes('..'), {
    message: 'must be a relative path inside the repository',
  });

/**
 * Env names that look like credentials are never passed to an agent process (ADR-022). The
 * same pattern the sandbox layer strips (ADR-051), so a name accepted here is never dropped.
 */
const SECRET_LIKE = SECRET_ENV_NAME;

/**
 * A user-supplied ACP agent command (ADR-027). soot only runs what is configured here, and only
 * with `--agent acp`. Paths in `args` are passed verbatim; the process runs in the task's
 * worktree, so use absolute paths.
 */
const AgentArgs = z
  .array(z.string().max(4096))
  .max(64)
  .default([])
  .refine(
    (args) => forbiddenAgentArg(args) === null,
    "an argument would skip or bypass the agent's approvals or sandbox; soot never passes it",
  );

const PassEnv = z
  .array(
    z
      .string()
      .regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
      .refine((n) => !SECRET_LIKE.test(n), 'credential-like variables are never passed'),
  )
  .max(32)
  .default([]);

const OneExecutable = z
  .string()
  .min(1)
  .max(4096)
  .refine((c) => !/[\n\r\0]/.test(c), 'one executable');

export const AcpAgentConfigSchema = z
  .object({
    command: OneExecutable,
    args: AgentArgs,
    passEnv: PassEnv,
  })
  .strict();

/**
 * A harness runner (ADR-047): the ACP adapter for Claude Code or Codex that the user installed
 * and signed in to. Only used with `--agent claude-code` / `--agent codex`. `command` must be an
 * absolute path (soot does not search PATH for it).
 */
export const HarnessAgentConfigSchema = z
  .object({
    command: OneExecutable.refine(isAbsolute, 'must be an absolute path to the adapter'),
    args: AgentArgs,
    passEnv: PassEnv,
    /** soot model ref → the adapter's model option value. */
    models: z.record(z.string().min(1).max(512), z.string().min(1).max(512)).optional(),
    /** The adapter's reported session mode must be one of these. */
    allowedModes: z.array(z.string().min(1).max(200)).min(1).max(20).optional(),
    startupTimeoutMs: z.number().int().min(100).max(600_000).optional(),
    cancelGraceMs: z.number().int().min(0).max(60_000).optional(),
  })
  .strict();

export const HarnessesConfigSchema = z
  .object({
    'claude-code': HarnessAgentConfigSchema.optional(),
    codex: HarnessAgentConfigSchema.optional(),
  })
  .strict();

/**
 * Optional model-backed decomposition (ADR-034). `model` is a model reference
 * (`provider/modelId`) from the user's own model registry file; soot names no vendor. Absent:
 * decomposition stays fixture-only. Present: recorded prompts still come from fixtures, and only
 * prompts without a fixture are sent to this model, and only when a client can be built for it
 * (callable provider, key variable set). Keys are never written here (ADR-022).
 */
export const DecomposerConfigSchema = z
  .object({
    /**
     * A model reference `provider/modelId`, or `auto` (ADR-043): soot picks the cheapest priced
     * model with structured output whose key is set, preferring tier medium or above.
     */
    model: z.union([
      z.literal('auto'),
      z
        .string()
        .min(3)
        .max(512)
        .regex(
          /^[^/\s]+\/\S+$/,
          'must be "auto" or a model reference "provider/modelId" from your models file',
        ),
    ]),
  })
  .strict();

const AbsolutePath = z
  .string()
  .min(1)
  .max(4096)
  .refine((p) => isAbsolute(p), 'must be an absolute path')
  .refine((p) => !p.split(/[\\/]/).includes('..'), 'must not contain ".."');

/**
 * Process sandbox for commands soot runs for an agent (ADR-051). Absent: `auto` (bwrap on
 * Linux, sandbox-exec on macOS, else the `none` fallback), no network, not required.
 */
export const SandboxConfigSchema = z
  .object({
    mode: z.enum(SANDBOX_MODES).default('auto'),
    /** Allow network from sandboxed processes. Real harnesses need it to reach their model. */
    network: z.boolean().default(false),
    /** Extra absolute paths made readable (e.g. a tool installed under your home). */
    readPaths: z.array(AbsolutePath).max(32).default([]),
    /** Extra absolute paths made writable. Never home, dotfiles, .git, soot's state or /. */
    writePaths: z
      .array(
        AbsolutePath.superRefine((p, ctx) => {
          const why = protectedWriteReason(p, { home: homedir(), dataDir: null });
          if (why !== null) ctx.addIssue({ code: 'custom', message: `not allowed: ${why}` });
        }),
      )
      .max(32)
      .default([]),
    /** Block tasks rather than run them without real OS isolation. */
    required: z.boolean().default(false),
    /** bwrap executable when it is not on PATH. */
    bwrapPath: AbsolutePath.optional(),
  })
  .strict()
  .refine((s) => !(s.required && s.mode === 'none'), {
    message: '"required": true cannot be combined with "mode": "none"',
  });

export const ProjectConfigSchema = z
  .object({
    version: z.literal(1),
    /**
     * Registry config file (see docs/guides/configuration.md), relative to this file. Optional
     * (ADR-043): without one, the models come only from the keys that are set (`autoModels`).
     */
    models: z.string().min(1).optional(),
    /**
     * Add models for well-known vendor keys that are set (ADR-043). Default true. Your models
     * file always wins for a vendor it configures.
     */
    autoModels: z.boolean().default(true),
    /**
     * Probe local runtimes (Ollama, LM Studio) for keyless models (ADR-045). Default true:
     * probe the default ports. `false`: never probe. `{"urls": [...]}`: probe these
     * OpenAI-compatible base URLs instead (`SOOT_LOCAL_MODEL_URLS` overrides);
     * `{"contextWindow": N}`: the window to assume for local models (default 4096). Off when
     * `autoModels` is false. Your models file always wins for a runtime it configures.
     */
    localModels: z
      .union([
        z.boolean(),
        z
          .object({
            urls: z
              .array(z.url({ protocol: /^https?$/ }))
              .min(1)
              .max(8)
              .optional(),
            /** Context window to assume for local models (default 4096, the runtimes' default). */
            contextWindow: z.int().min(512).max(10_000_000).optional(),
          })
          .strict(),
      ])
      .default(true),
    policy: z.enum(['economy', 'balanced', 'quality']).default('balanced'),
    /** Project checks soot runs for every task that changes files. */
    checks: z.array(CheckSchema).default([]),
    /**
     * Extra acceptance commands per task id (also run for read-only tasks). The key `"*"`
     * (ADR-057) is used when the task id has no specific entry, so a model-planned id can
     * still be verified.
     */
    acceptance: z.record(z.union([SafeId, z.literal('*')]), z.array(CheckSchema)).default({}),
    /** Paths no task may change, even inside its lease. */
    protectedPaths: z.array(RelativePath).default([]),
    /** Exact `argv[0]` values allowed to run. */
    allowedExecutables: z.array(z.string().min(1)).default([]),
    concurrency: z.number().int().min(1).max(16).default(4),
    attemptTimeoutMs: z.number().int().positive().optional(),
    /**
     * Wall-clock limit for one model call in ms: one --agent api try (with its repair round
     * and the adapter's transient retries) or one planner call. Default 120000 (ADR-040).
     */
    modelCallTimeoutMs: z.number().int().min(100).max(3_600_000).optional(),
    /**
     * Bytes of a failing check's output (last part, ANSI-stripped, key-redacted) that soot hands
     * to the retry or escalation of that task. Default 4096, at most 16384; 0 turns it off.
     */
    retryCheckOutputBytes: z.number().int().min(0).max(16_384).default(4096),
    /**
     * Bytes of a rejected attempt's diff (first part, key-redacted) that soot hands to the
     * retry or escalation of that task, which starts from a reset worktree. Default 8192, at
     * most 32768; 0 turns it off.
     */
    retryDiffBytes: z.number().int().min(0).max(32_768).default(8192),
    /**
     * What `--agent api` models may reply with (ADR-048): `auto` = targeted "replace" edits,
     * new files, or whole files; `whole` = ADR-039 whole-file replies only. Default `auto`.
     */
    apiEditFormat: z.enum(['auto', 'whole']).default('auto'),
    /** Escalation limits and budgets (`@soot/escalation` EscalationConfig fields). */
    escalation: z.record(z.string(), z.unknown()).optional(),
    /** Extra recorded decompositions (JSON array of {id, prompt, tasks}), relative to this file. */
    fixtures: z.string().min(1).optional(),
    /** ACP agent to spawn for `--agent acp` (never used otherwise). */
    acpAgent: AcpAgentConfigSchema.optional(),
    /** Harness runners for `--agent claude-code` / `--agent codex` (ADR-047). */
    harnesses: HarnessesConfigSchema.optional(),
    /** Model for prompts with no recorded fixture (ADR-034). Absent: fixtures only. */
    decomposer: DecomposerConfigSchema.optional(),
    /** Process sandbox for checks and the ACP agent process (ADR-051). */
    sandbox: SandboxConfigSchema.optional(),
    /**
     * Written complexity levels (ADR-059). After a model plans the tasks, that model grades each
     * task low, medium or high against written level descriptions, and the grade replaces the
     * planner's own label. Absent: off. Present (even empty): on unless `enabled` is false.
     */
    complexityGrading: z
      .object({
        enabled: z.boolean().optional(),
        /** One short paragraph about this codebase, placed before the question. */
        projectContext: z.string().min(1).max(2000).optional(),
        /** This project's words for "several places that must all match" (added to "high"). */
        severalPlacesExample: z.string().min(1).max(400).optional(),
        /** Grading calls per task (default 3). */
        votes: z.number().int().min(1).max(9).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export interface LoadedConfig {
  readonly path: string;
  readonly dir: string;
  readonly config: ProjectConfig;
  /** `null` when soot.config.json names no models file (auto pool only, ADR-043). */
  readonly modelsPath: string | null;
  readonly fixturesPath: string | null;
  readonly checks: readonly CheckCommand[];
  readonly acceptance: Readonly<Record<string, readonly CheckCommand[]>>;
  readonly policy: CommandPolicy;
  /** Effective sandbox settings (defaults when the config has no `sandbox` block). */
  readonly sandbox: SandboxSettings;
}

const toCheck = (c: z.infer<typeof CheckSchema>): CheckCommand => ({
  name: c.name,
  kind: c.kind,
  argv: c.argv,
  ...(c.timeoutMs === undefined ? {} : { timeoutMs: c.timeoutMs }),
  ...(c.required === undefined ? {} : { required: c.required }),
});

export function loadProjectConfig(path: string): LoadedConfig {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    throw new ConfigError(
      code === 'ENOENT'
        ? `no soot config at ${path} (create ${CONFIG_FILE}; see docs/guides/installation.md)`
        : `cannot read ${path}: ${(error as Error).message}`,
    );
  }
  const parsed = ProjectConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ');
    throw new ConfigError(`invalid ${path}: ${issues}`);
  }
  const config = parsed.data;
  const dir = dirname(resolve(path));
  return {
    path: resolve(path),
    dir,
    config,
    modelsPath: config.models === undefined ? null : resolve(dir, config.models),
    fixturesPath: config.fixtures === undefined ? null : resolve(dir, config.fixtures),
    checks: config.checks.map(toCheck),
    acceptance: Object.fromEntries(
      Object.entries(config.acceptance).map(([id, list]) => [id, list.map(toCheck)]),
    ),
    policy: { allowedExecutables: config.allowedExecutables },
    sandbox: toSandboxSettings(config.sandbox),
  };
}

function toSandboxSettings(s: ProjectConfig['sandbox']): SandboxSettings {
  if (s === undefined) return DEFAULT_SANDBOX_SETTINGS;
  return {
    mode: s.mode,
    network: s.network,
    readPaths: s.readPaths,
    writePaths: s.writePaths,
    required: s.required,
    ...(s.bwrapPath === undefined ? {} : { bwrapPath: s.bwrapPath }),
  };
}

/** Repository-relative form of `path`, or `null` when it lies outside `root`. */
export function insideRepo(root: string, path: string): string | null {
  const rel = relative(root, path);
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return null;
  return rel.split(sep).join('/');
}
