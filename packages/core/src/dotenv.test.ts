import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DotEnvError, loadDotEnv, parseDotEnv } from './dotenv.js';

describe('parseDotEnv', () => {
  it('reads assignments, ignores comments and blanks, and keeps the last duplicate', () => {
    expect(
      parseDotEnv(`
# comment
SOOT_LOG_LEVEL=debug

export OPENAI_API_KEY=sk-test
SOOT_LOG_LEVEL=info
`),
    ).toEqual({ SOOT_LOG_LEVEL: 'info', OPENAI_API_KEY: 'sk-test' });
  });

  it('parses quotes, escapes, and unquoted comments', () => {
    expect(parseDotEnv(`A="hello world"`)).toEqual({ A: 'hello world' });
    expect(parseDotEnv(`B='keeps "quotes"'`)).toEqual({ B: 'keeps "quotes"' });
    expect(parseDotEnv(`C="line\\nbreak\\t!"`)).toEqual({ C: 'line\nbreak\t!' });
    expect(parseDotEnv(`D=unquoted # trail`)).toEqual({ D: 'unquoted' });
    expect(parseDotEnv(`E=`)).toEqual({ E: '' });
  });

  it('fails clearly on invalid syntax without echoing values', () => {
    expect(() => parseDotEnv('not-an-assignment', 'cwd/.env')).toThrow(DotEnvError);
    expect(() => parseDotEnv('not-an-assignment', 'cwd/.env')).toThrow(
      /cwd\/.env:1: expected NAME=VALUE/,
    );
    expect(() => parseDotEnv('1BAD=x', 'f')).toThrow(/f:1: invalid variable name/);
    expect(() => parseDotEnv('A="unterminated', 'f')).toThrow(/f:1: unterminated quoted value/);
    const err = (() => {
      try {
        parseDotEnv('SECRET=super-secret-value\nnope', 'f');
        return null;
      } catch (e) {
        return (e as Error).message;
      }
    })();
    expect(err).toMatch(/f:2: expected NAME=VALUE/);
    expect(err).not.toContain('super-secret-value');
  });
});

describe('loadDotEnv', () => {
  const tmp = () => mkdtempSync(join(tmpdir(), 'soot-dotenv-'));

  it('is silent when the file is missing and returns a copy of env', () => {
    const cwd = tmp();
    const env = { SOOT_LOG_LEVEL: 'warn' };
    const loaded = loadDotEnv({ cwd, env });
    expect(loaded.loadedFrom).toBeNull();
    expect(loaded.env).toEqual(env);
    expect(loaded.env).not.toBe(env);
  });

  it('loads values for unset keys and leaves already-set variables alone', () => {
    const cwd = tmp();
    writeFileSync(
      join(cwd, '.env'),
      'SOOT_LOG_LEVEL=debug\nSOOT_DATA_DIR=/from-file\nOPENAI_API_KEY=from-file\n',
    );
    const loaded = loadDotEnv({
      cwd,
      env: { SOOT_LOG_LEVEL: 'error', OPENAI_API_KEY: undefined },
    });
    expect(loaded.loadedFrom).toBe(join(cwd, '.env'));
    expect(loaded.env.SOOT_LOG_LEVEL).toBe('error');
    expect(loaded.env.SOOT_DATA_DIR).toBe('/from-file');
    expect(loaded.env.OPENAI_API_KEY).toBe('from-file');
  });

  it('does not override a variable that is set to an empty string', () => {
    const cwd = tmp();
    writeFileSync(join(cwd, '.env'), 'SOOT_LOG_LEVEL=debug\n');
    const loaded = loadDotEnv({ cwd, env: { SOOT_LOG_LEVEL: '' } });
    expect(loaded.env.SOOT_LOG_LEVEL).toBe('');
  });

  it('does not walk parent directories', () => {
    const parent = tmp();
    writeFileSync(join(parent, '.env'), 'SOOT_LOG_LEVEL=debug\n');
    const cwd = join(parent, 'child');
    mkdirSync(cwd);
    const loaded = loadDotEnv({ cwd, env: {} });
    expect(loaded.loadedFrom).toBeNull();
    expect(loaded.env.SOOT_LOG_LEVEL).toBeUndefined();
  });

  it('fails clearly when the file is unreadable as text of assignments', () => {
    const cwd = tmp();
    mkdirSync(join(cwd, '.env'));
    expect(() => loadDotEnv({ cwd, env: {} })).toThrow(DotEnvError);
    expect(() => loadDotEnv({ cwd, env: {} })).toThrow(/is not a file/);
  });
});
