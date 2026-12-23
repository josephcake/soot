/**
 * ADR-059: the optional "complexityGrading" block in soot.config.json, through the engine.
 * Mock model clients only: `fetch` is replaced with a spy that rejects, so any attempt to
 * reach a network fails the test.
 */
import { createMockModelClient, type ModelClient } from '@soot/provider-adapters';
import type { Task } from '@soot/task-graph';
import { SootEngine, unattendedApprovals, type ModelClientFactory } from '@soot/cli';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cli, createDemoRepo, type DemoRepo } from './helpers/demo-repo.js';

const SLOW = 60_000;
const UNKNOWN = 'Add a short release note for the demo app.';

let repo: DemoRepo | null = null;
let fetchSpy: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchSpy = vi.fn(() => Promise.reject(new Error('network access is forbidden in this test')));
  vi.stubGlobal('fetch', fetchSpy);
});
afterEach(() => {
  repo?.dispose();
  repo = null;
  expect(fetchSpy).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

function demoWith(complexityGrading: Record<string, unknown> | null): DemoRepo {
  const r = createDemoRepo();
  const cfg = JSON.parse(r.read('soot.config.json')) as Record<string, unknown>;
  cfg.decomposer = { model: 'anthropic/claude-haiku-5-5' };
  if (complexityGrading !== null) cfg.complexityGrading = complexityGrading;
  r.write('soot.config.json', `${JSON.stringify(cfg, null, 2)}\n`);
  writeFileSync(
    join(r.top, 'note-agent.json'),
    JSON.stringify({
      version: 1,
      tasks: { 'add-release-note': { writes: { 'docs/release-note.md': 'Release note.\n' } } },
    }),
  );
  r.commitAll('configure a decomposer model and complexity grading');
  return r;
}

const noteTask: Task = {
  id: 'add-release-note',
  title: 'Add a release note',
  instructions: 'Write docs/release-note.md with one line.',
  acceptanceCriteria: ['docs/release-note.md exists.'],
  requiredCapabilities: ['docs'],
  complexity: 'low',
  estimate: { inputTokens: 800, outputTokens: 100, costUsd: null },
  files: { read: [], write: ['docs/release-note.md'] },
  dependsOn: [],
};

/** First turn: the plan. Every later call (the grading calls) gets `grade`. */
const planThenGrade = (grade: string) =>
  createMockModelClient({
    provider: 'anthropic',
    modelId: 'claude-haiku-5-5',
    turns: [
      {
        text: JSON.stringify({ tasks: [noteTask] }),
        usage: { inputTokens: 700, outputTokens: 150 },
      },
      { text: grade, usage: { inputTokens: 200, outputTokens: 90 } },
    ],
  });

function engineFor(r: DemoRepo, factory: ModelClientFactory, lines: string[] = []) {
  const say = (line: string) => void lines.push(line);
  return new SootEngine({
    cwd: r.root,
    dataDir: r.dataDir,
    agent: { kind: 'mock', script: '../note-agent.json' },
    approvals: unattendedApprovals(),
    gitEnv: r.env,
    modelEnv: r.env,
    modelClientFactory: factory,
    log: { level: 'info', enabled: () => true, info: say, warn: say, error: say, debug: say },
  });
}

describe('soot.config.json "complexityGrading" (mock clients only)', () => {
  it(
    'absent: the planner is called once and its label stands',
    async () => {
      const r = (repo = demoWith(null));
      const mock = planThenGrade('high');
      const planned = await engineFor(r, (): ModelClient => mock).plan({ prompt: UNKNOWN });
      if (!planned.ok) throw new Error(planned.output.text);
      expect(mock.calls()).toBe(1);
      expect(planned.plan.graph.tasks.map((t) => t.complexity)).toEqual(['low']);
      expect(planned.plan.source).not.toHaveProperty('complexityGrading');
    },
    SLOW,
  );

  it(
    'present: each task is graded three times and the grade replaces the planner label',
    async () => {
      const r = (repo = demoWith({
        projectContext: 'You are grading one task in the demo app.',
        severalPlacesExample: 'in the demo: the page, its styles and its test',
      }));
      const mock = planThenGrade('medium');
      const lines: string[] = [];
      const out = await engineFor(r, (): ModelClient => mock, lines).run({
        prompt: UNKNOWN,
        runId: 'graded',
      });
      expect(out.ok).toBe(true);
      expect(mock.calls()).toBe(4);
      expect(lines.join('\n')).toMatch(
        /soot: complexity: add-release-note: medium; planner said low; answers: low 0, medium 3, high 0/,
      );
      // The grading calls are part of planning: counted in its calls and its usage, and each
      // grade is in the run report next to the planner's own label.
      expect(out.data).toMatchObject({
        decomposition: {
          kind: 'model',
          attempts: 4,
          usage: { inputTokens: 700 + 3 * 200, outputTokens: 150 + 3 * 90 },
          complexityGrading: {
            calls: 3,
            grades: [
              {
                taskId: 'add-release-note',
                plannerComplexity: 'low',
                complexity: 'medium',
                basis: 'majority',
                votes: { low: 0, medium: 3, high: 0 },
                failedVotes: 0,
              },
            ],
          },
        },
      });
    },
    SLOW,
  );

  it(
    'present but the grader gives no usable answer: the planner label is kept and the run goes on',
    async () => {
      const r = (repo = demoWith({ votes: 1 }));
      const mock = planThenGrade('it depends');
      const lines: string[] = [];
      const out = await engineFor(r, (): ModelClient => mock, lines).run({
        prompt: UNKNOWN,
        runId: 'ungraded',
      });
      expect(out.ok).toBe(true);
      expect(mock.calls()).toBe(2);
      expect(lines.join('\n')).toMatch(
        /the grader gave no usable answer; the planner's label low is kept/,
      );
    },
    SLOW,
  );

  it(
    'enabled: false turns it off; unknown keys are rejected by the strict schema',
    async () => {
      const off = (repo = demoWith({ enabled: false }));
      const mock = planThenGrade('high');
      const planned = await engineFor(off, (): ModelClient => mock).plan({ prompt: UNKNOWN });
      if (!planned.ok) throw new Error(planned.output.text);
      expect(mock.calls()).toBe(1);
      off.dispose();

      const bad = (repo = demoWith({ levels: 5 }));
      const out = await cli(bad, ['config']);
      expect(out.code).toBe(1);
      expect(out.stderr).toMatch(/complexityGrading/);
    },
    SLOW,
  );
});
