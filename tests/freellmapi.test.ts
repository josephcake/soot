/**
 * FreeLLMAPI is a separate project (https://github.com/tashfeenahmed/freellmapi). These tests
 * cover soot's documented `openai-compatible` setup against a fake local `/v1` server. Default
 * CI never starts or calls a real FreeLLMAPI process. A live test runs only when the user opts
 * in and a server is already listening; it never prints the unified key.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelRegistry, parseRegistryConfig } from '@soot/model-registry';
import { createModelClient } from '@soot/provider-adapters';
import { startFakeOpenAi, type FakeOpenAi } from './helpers/fake-openai.js';

const README = fileURLToPath(new URL('../README.md', import.meta.url));
const FAKE_KEY = 'fake-freellmapi-key-not-a-secret-0001';

const readmeRegistry = (): unknown => {
  const text = readFileSync(README, 'utf8');
  const section = text.split('## Free models with FreeLLMAPI')[1];
  const fence = section === undefined ? undefined : /```json\n([\s\S]*?)\n```/.exec(section);
  if (fence?.[1] === undefined) {
    throw new Error('README is missing the FreeLLMAPI JSON snippet');
  }
  return JSON.parse(fence[1]) as unknown;
};

describe('FreeLLMAPI openai-compatible setup', () => {
  let server: FakeOpenAi | null = null;
  afterEach(async () => {
    await server?.close();
    server = null;
  });

  it('loads the README registry snippet and can build a client', () => {
    const parsed = parseRegistryConfig(readmeRegistry());
    const registry = new ModelRegistry(parsed);
    const provider = registry.provider('freellmapi');
    const model = registry.get('freellmapi/auto');
    expect(provider).toMatchObject({
      id: 'freellmapi',
      kind: 'openai-compatible',
      baseURL: 'http://localhost:3001/v1',
      apiKeyEnv: 'FREELLMAPI_KEY',
    });
    expect(model).toMatchObject({
      ref: 'freellmapi/auto',
      modelId: 'auto',
    });
    expect(model?.pricing).toMatchObject({ inputPerMTokUsd: 0, outputPerMTokUsd: 0 });
    if (provider === undefined || model === undefined) throw new Error('registry setup failed');
    expect(() =>
      createModelClient(provider, model, { env: { FREELLMAPI_KEY: FAKE_KEY } }),
    ).not.toThrow();
  });

  it('sends a request to a fake local /v1 endpoint that looks like FreeLLMAPI', async () => {
    server = await startFakeOpenAi(() => ({
      content: 'hello from the fake FreeLLMAPI endpoint',
      promptTokens: 8,
      completionTokens: 4,
    }));
    const snippet = readmeRegistry() as {
      version: number;
      providers: Record<string, unknown>[];
      models: Record<string, unknown>[];
    };
    const registry = new ModelRegistry(
      parseRegistryConfig({
        ...snippet,
        providers: [{ ...snippet.providers[0], baseURL: server.baseURL }],
      }),
    );
    const provider = registry.provider('freellmapi');
    const model = registry.get('freellmapi/auto');
    if (provider === undefined || model === undefined) throw new Error('registry setup failed');
    const client = createModelClient(provider, model, { env: { FREELLMAPI_KEY: FAKE_KEY } });
    const response = await client.generate({
      messages: [{ role: 'user', content: 'ping' }],
    });
    expect(response.text).toBe('hello from the fake FreeLLMAPI endpoint');
    expect(response.usage).toMatchObject({ inputTokens: 8, outputTokens: 4 });
    expect(server.requests).toHaveLength(1);
    expect(server.requests[0]?.path).toMatch(/\/chat\/completions$/);
    expect(server.requests[0]?.body.model).toBe('auto');
    expect(server.requests[0]?.authorization).toBe(`Bearer ${FAKE_KEY}`);
    expect(JSON.stringify(response)).not.toContain(FAKE_KEY);
  });
});

const LIVE_FLAG = process.env.SOOT_LIVE_FREELLMAPI;
const liveOptedIn = LIVE_FLAG === '1' || LIVE_FLAG === 'true';
const liveBaseURL = 'http://127.0.0.1:3001/v1';

const probeLive = async (): Promise<string | null> => {
  if (!liveOptedIn) return null;
  try {
    const res = await fetch(`${liveBaseURL}/models`, { signal: AbortSignal.timeout(500) });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: { id?: string }[] };
    const model = body.data?.find((entry) => typeof entry.id === 'string')?.id;
    return model ?? 'auto';
  } catch {
    return null;
  }
};

const liveModel = await probeLive();

describe.skipIf(!liveOptedIn || liveModel === null)(
  'live FreeLLMAPI (opt-in, local process only)',
  () => {
    it('generates text through the openai-compatible adapter without printing the key', async () => {
      if (liveModel === null) return;
      const key = process.env.FREELLMAPI_KEY;
      if (key === undefined || key === '') {
        throw new Error('SOOT_LIVE_FREELLMAPI is set but FREELLMAPI_KEY is missing');
      }
      const registry = new ModelRegistry(
        parseRegistryConfig({
          version: 1,
          providers: [
            {
              id: 'freellmapi',
              kind: 'openai-compatible',
              baseURL: liveBaseURL,
              apiKeyEnv: 'FREELLMAPI_KEY',
            },
          ],
          models: [{ provider: 'freellmapi', modelId: liveModel }],
        }),
      );
      const provider = registry.provider('freellmapi');
      const model = registry.get(`freellmapi/${liveModel}`);
      if (provider === undefined || model === undefined) throw new Error('registry setup failed');
      try {
        const response = await createModelClient(provider, model, {
          env: { FREELLMAPI_KEY: key },
        }).generate({
          messages: [{ role: 'user', content: 'Reply with the single word ok.' }],
          maxOutputTokens: 32,
        });
        expect(response.text.length).toBeGreaterThan(0);
        expect(JSON.stringify(response)).not.toContain(key);
      } catch (error) {
        const printed = `${(error as Error).message}\n${JSON.stringify(error)}`;
        expect(printed).not.toContain(key);
        throw error;
      }
    });
  },
);
