// lefthook ベースの thin wrapper をエンドツーエンドで検証

import { writeFileSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { describe, expect, test, afterEach } from 'vitest';
import { mkdtemp, rm, cp } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { isLefthookSkipped } from './helpers.ts';

const REPO_ROOT = resolve(import.meta.dirname, '../..');
const LEFTHOOK_DISABLED =
  isLefthookSkipped('post-tool-fix') || isLefthookSkipped('post-tool-check');
const HOOK_SCRIPT = resolve(import.meta.dirname, 'post-tool-lint.ts');

let testDir: string;

afterEach(async () => {
  if (testDir) {
    await rm(testDir, { recursive: true, force: true });
  }
});

async function setupTestDir(): Promise<string> {
  testDir = await mkdtemp(join(tmpdir(), 'post-tool-lint-test-'));
  await cp(join(REPO_ROOT, '.editorconfig'), join(testDir, '.editorconfig'));
  return testDir;
}

function runHook(filePath: string): { stdout: string; exitCode: number } {
  const input = JSON.stringify({
    tool_name: 'Write',
    tool_input: { file_path: filePath },
  });
  const result = spawnSync('tsx', [HOOK_SCRIPT], {
    input,
    encoding: 'utf-8',
    cwd: REPO_ROOT,
  });
  return { stdout: (result.stdout ?? '').trim(), exitCode: result.status ?? 1 };
}

describe('Nonexistent file', () => {
  test('skip: nonexistent file returns empty', async () => {
    const dir = await setupTestDir();
    const { stdout, exitCode } = runHook(join(dir, 'nonexistent.sh'));
    expect(exitCode).toBe(0);
    expect(stdout).toBe('');
  });
});

describe('Unmatched extension', () => {
  test('skip: .py file returns empty', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'script.py');
    writeFileSync(filePath, "print('hello')");
    const { stdout, exitCode } = runHook(filePath);
    expect(exitCode).toBe(0);
    expect(stdout).toBe('');
  });
});

describe('Clean files', () => {
  test('clean .sh file produces no output', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'clean.sh');
    writeFileSync(filePath, '#!/usr/bin/env bash\necho "hello world"\n');
    const { stdout, exitCode } = runHook(filePath);
    expect(exitCode).toBe(0);
    expect(stdout).toBe('');
  });

  test('clean .ts file produces no output', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'clean.ts');
    writeFileSync(filePath, 'const x = 1;\n');
    const { stdout, exitCode } = runHook(filePath);
    expect(exitCode).toBe(0);
    expect(stdout).toBe('');
  });

  test('clean .yml file produces no output', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'clean.yml');
    writeFileSync(filePath, 'key: value\nlist:\n  - item1\n  - item2\n');
    const { stdout, exitCode } = runHook(filePath);
    expect(exitCode).toBe(0);
    expect(stdout).toBe('');
  });

  test('clean .toml file produces no output', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'clean.toml');
    writeFileSync(filePath, '[section]\nkey = "value"\n');
    const { stdout, exitCode } = runHook(filePath);
    expect(exitCode).toBe(0);
    expect(stdout).toBe('');
  });
});

describe('Lint error diagnostics', () => {
  test.skipIf(LEFTHOOK_DISABLED)('shellcheck warning produces hookSpecificOutput', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'warn.sh');
    writeFileSync(filePath, '#!/usr/bin/env bash\necho $UNQUOTED_VAR\n');
    const { stdout, exitCode } = runHook(filePath);
    expect(exitCode).toBe(0);
    expect(stdout).toContain('hookSpecificOutput');
    expect(stdout).toContain('additionalContext');
  });
});

describe('Fix application', () => {
  test.skipIf(LEFTHOOK_DISABLED)('shfmt formats .sh file', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'test.sh');
    writeFileSync(filePath, '#!/usr/bin/env bash\nif true; then\n  echo "hello"\nfi\n');
    runHook(filePath);
    const content = readFileSync(filePath, 'utf-8');
    expect(content).toContain('    ');
  });

  test.skipIf(LEFTHOOK_DISABLED)('biome formats .ts file', async () => {
    const dir = await setupTestDir();
    const filePath = join(dir, 'format.ts');
    writeFileSync(filePath, 'const x   =   1;\n');
    runHook(filePath);
    const content = readFileSync(filePath, 'utf-8');
    expect(content).toBe('const x = 1;\n');
  });
});
