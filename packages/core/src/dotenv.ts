import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

/** Thrown when a `.env` file exists but cannot be read or parsed. */
export class DotEnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DotEnvError';
  }
}

const VAR_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

export interface LoadDotEnvOptions {
  /** Directory whose `.env` file is considered (only this path; parents are not walked). */
  readonly cwd: string;
  /** Already-set variables; these always win over values from the file. */
  readonly env: Readonly<Record<string, string | undefined>>;
}

export interface LoadDotEnvResult {
  readonly env: Record<string, string | undefined>;
  /** Absolute path of the file that was loaded, or `null` when none was present. */
  readonly loadedFrom: string | null;
}

/**
 * Parse a dotenv body into a name→value map.
 *
 * Supports blank lines, `#` comments, optional `export `, unquoted values,
 * and single- or double-quoted values. Double quotes honour `\\`, `\"`, `\n`,
 * `\r` and `\t`. Duplicate names keep the last assignment. Never logs values.
 */
export function parseDotEnv(text: string, label = '.env'): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const trimmed = (lines[i] ?? '').trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const line = trimmed.startsWith('export ')
      ? trimmed.slice('export '.length).trimStart()
      : trimmed;
    const eq = line.indexOf('=');
    if (eq <= 0) {
      throw new DotEnvError(`${label}:${String(i + 1)}: expected NAME=VALUE`);
    }
    const name = line.slice(0, eq).trim();
    if (!VAR_NAME.test(name)) {
      throw new DotEnvError(`${label}:${String(i + 1)}: invalid variable name`);
    }
    try {
      out[name] = parseDotEnvValue(line.slice(eq + 1));
    } catch (error) {
      throw new DotEnvError(`${label}:${String(i + 1)}: ${(error as Error).message}`);
    }
  }
  return out;
}

function parseDotEnvValue(raw: string): string {
  const start = raw.trimStart();
  const quote = start[0];
  if (quote === '"' || quote === "'") return unquote(start, quote);
  const comment = /(?:^| )#/.exec(raw);
  const body = comment === null ? raw : raw.slice(0, comment.index);
  return body.trim();
}

function unquote(raw: string, quote: '"' | "'"): string {
  let out = '';
  let i = 1;
  while (i < raw.length) {
    const char = raw[i] ?? '';
    if (char === quote) {
      const rest = raw.slice(i + 1).trim();
      if (rest !== '' && !rest.startsWith('#')) {
        throw new Error('unexpected text after quoted value');
      }
      return out;
    }
    if (char === '\\' && quote === '"') {
      const next = raw[i + 1];
      if (next === undefined) throw new Error('unterminated quoted value');
      const escaped: Record<string, string> = { '\\': '\\', '"': '"', n: '\n', r: '\r', t: '\t' };
      const value = escaped[next];
      if (value === undefined) throw new Error('unknown escape sequence');
      out += value;
      i += 2;
      continue;
    }
    out += char;
    i += 1;
  }
  throw new Error('unterminated quoted value');
}

/**
 * Load `$cwd/.env` if it exists and fill in variables that are not already set
 * on `env`. A missing file is silent. An unreadable or invalid file throws
 * `DotEnvError` with the path and a reason, never the file's values.
 */
export function loadDotEnv(options: LoadDotEnvOptions): LoadDotEnvResult {
  const file = resolve(options.cwd, '.env');
  let text: string;
  try {
    const stat = statSync(file);
    if (!stat.isFile()) throw new DotEnvError(`${file} is not a file`);
    text = readFileSync(file, 'utf8');
  } catch (error) {
    if (error instanceof DotEnvError) throw error;
    const err = error as NodeJS.ErrnoException;
    if (err.code === 'ENOENT') return { env: { ...options.env }, loadedFrom: null };
    throw new DotEnvError(`cannot read ${file}: ${err.message}`);
  }
  const parsed = parseDotEnv(text, file);
  const env: Record<string, string | undefined> = { ...options.env };
  for (const [key, value] of Object.entries(parsed)) {
    env[key] ??= value;
  }
  return { env, loadedFrom: file };
}
