import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { main, type CliIo } from './cli.js';

function cli(
  cwd: string,
  env: Record<string, string | undefined>,
): { io: CliIo; out: { stdout: string; stderr: string } } {
  const out = { stdout: '', stderr: '' };
  return {
    out,
    io: {
      stdout: (text) => {
        out.stdout += text;
      },
      stderr: (text) => {
        out.stderr += text;
      },
      stdin: Readable.from([]),
      stdinIsTTY: false,
      stdoutIsTTY: false,
      env: { HOME: cwd, PATH: process.env.PATH, SOOT_LOCAL_MODELS: 'off', ...env },
      cwd,
    },
  };
}

describe('soot loads cwd/.env', () => {
  const tmp = () => {
    const cwd = mkdtempSync(join(tmpdir(), 'soot-cli-dotenv-'));
    writeFileSync(join(cwd, 'soot.config.json'), `${JSON.stringify({ version: 1 })}\n`);
    return cwd;
  };

  it('applies SOOT_LOG_LEVEL from .env when it is not already set', async () => {
    const cwd = tmp();
    writeFileSync(join(cwd, '.env'), 'SOOT_LOG_LEVEL=debug\nSOOT_DATA_DIR=./from-env\n');
    const { io, out } = cli(cwd, {});
    expect(await main(['models'], io)).toBe(0);
    expect(out.stderr).toMatch(/loaded env from /);
    expect(out.stderr).toMatch(/from-env/);
    expect(out.stderr).not.toMatch(/from-file-secret|sk-/);
  });

  it('lets already-set variables win over .env', async () => {
    const cwd = tmp();
    writeFileSync(join(cwd, '.env'), 'SOOT_LOG_LEVEL=debug\nSOOT_DATA_DIR=./from-env\n');
    const { io, out } = cli(cwd, {
      SOOT_LOG_LEVEL: 'silent',
      SOOT_DATA_DIR: join(cwd, 'from-proc'),
    });
    expect(await main(['models'], io)).toBe(0);
    expect(out.stderr).toBe('');
  });

  it('ignores a missing .env', async () => {
    const cwd = tmp();
    const { io, out } = cli(cwd, { SOOT_LOG_LEVEL: 'silent' });
    expect(await main(['models'], io)).toBe(0);
    expect(out.stderr).toBe('');
    expect(out.stdout.length).toBeGreaterThan(0);
  });

  it('fails clearly on an invalid .env and does not print its values', async () => {
    const cwd = tmp();
    writeFileSync(join(cwd, '.env'), 'OPENAI_API_KEY=sk-must-not-appear\nthis is not valid\n');
    const { io, out } = cli(cwd, { SOOT_LOG_LEVEL: 'debug' });
    expect(await main(['models'], io)).toBe(1);
    expect(out.stderr).toMatch(/expected NAME=VALUE/);
    expect(out.stderr).not.toContain('sk-must-not-appear');
    expect(out.stdout).toBe('');
  });
});
