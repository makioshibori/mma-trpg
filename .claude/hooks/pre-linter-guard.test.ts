import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, test, beforeAll, afterEach } from 'vitest';
import {
  checkLinterGuard,
  loadLinterGuardConfig,
  resetLinterGuardCache,
} from './pre-linter-guard.ts';
import type { LinterGuardConfig } from './pre-linter-guard.ts';
import { makeHookInput, loadTestLinterGuardConfig } from './helpers.ts';

const HOOK_SCRIPT = resolve(import.meta.dirname, './pre-linter-guard.ts');

function runHookScript(stdinData: string) {
  return spawnSync('tsx', [HOOK_SCRIPT], {
    input: stdinData,
    encoding: 'utf-8',
  });
}

let linterConfig: LinterGuardConfig;

beforeAll(() => {
  linterConfig = loadTestLinterGuardConfig();
});

describe('loadLinterGuardConfig', () => {
  test('linter_guard.files is populated', () => {
    const config = loadTestLinterGuardConfig();
    expect(config.linter_guard.files.length).toBeGreaterThan(0);
    expect(config.linter_guard.files).toContain('.prettierrc.json');
  });
});

describe('Allowed cases', () => {
  test('Edit src/app.ts is allowed', () => {
    const input = makeHookInput('Edit', { file_path: 'src/app.ts' });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });

  test('Write src/config.json is allowed', () => {
    const input = makeHookInput('Write', { file_path: 'src/config.json' });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });

  test('Edit package.json is allowed', () => {
    const input = makeHookInput('Edit', { file_path: 'package.json' });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });
});

describe('Blocked cases', () => {
  test('BLOCK: Edit .prettierrc.json', () => {
    const input = makeHookInput('Edit', { file_path: '.prettierrc.json' });
    const result = checkLinterGuard(input, linterConfig);
    expect(result).toBe(
      "BLOCKED: linter/formatter config file '.prettierrc.json' is protected (matched '.prettierrc.json'). Fix the code, not the config.",
    );
  });

  test('BLOCK: Write lefthook.yml', () => {
    const input = makeHookInput('Write', { file_path: 'lefthook.yml' });
    const result = checkLinterGuard(input, linterConfig);
    expect(result).toBe(
      "BLOCKED: linter/formatter config file 'lefthook.yml' is protected (matched 'lefthook.yml'). Fix the code, not the config.",
    );
  });

  test('BLOCK: Edit subdirectory path distinguishes filePath from pattern', () => {
    const input = makeHookInput('Edit', { file_path: 'configs/.prettierrc.json' });
    const result = checkLinterGuard(input, linterConfig);
    expect(result).toBe(
      "BLOCKED: linter/formatter config file 'configs/.prettierrc.json' is protected (matched '.prettierrc.json'). Fix the code, not the config.",
    );
  });
});

describe('Bash bypass blocked', () => {
  test('BLOCK: Bash redirect to protected file', () => {
    const input = makeHookInput('Bash', { command: 'cat > lefthook.yml <<EOF\n{}\nEOF' });
    const result = checkLinterGuard(input, linterConfig);
    expect(result).toBe(
      "BLOCKED: Bash command targets protected config file (matched 'lefthook.yml')",
    );
  });

  test('BLOCK: Bash cp to protected file', () => {
    const input = makeHookInput('Bash', { command: 'cp template.json lefthook.yml' });
    const result = checkLinterGuard(input, linterConfig);
    expect(result).toBe(
      "BLOCKED: Bash command targets protected config file (matched 'lefthook.yml')",
    );
  });
});

describe('Bash read-only and non-protected allowed', () => {
  test('Bash: cat lefthook.yml (read only) is allowed', () => {
    const input = makeHookInput('Bash', { command: 'cat lefthook.yml' });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });

  test('Bash: grep pattern lefthook.yml is allowed', () => {
    const input = makeHookInput('Bash', { command: 'grep pattern lefthook.yml' });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });

  test('Bash: echo hello > src/app.ts (non-protected) is allowed', () => {
    const input = makeHookInput('Bash', { command: 'echo hello > src/app.ts' });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });
});

describe('Git whitelist', () => {
  test('Bash: git commit mentioning .prettierrc in message is allowed', () => {
    const input = makeHookInput('Bash', {
      command: 'git commit -m "refactor: update .prettierrc handling"',
    });
    expect(checkLinterGuard(input, linterConfig)).toBeNull();
  });
});

describe('checkLinterGuard: invalid config', () => {
  test('missing linter_guard key throws TypeError', () => {
    const badConfig = { wrong_key: [] } as unknown as LinterGuardConfig;
    const input = makeHookInput('Edit', { file_path: '.prettierrc.json' });
    expect(() => checkLinterGuard(input, badConfig)).toThrow(TypeError);
  });

  test('linter_guard.files is null throws TypeError', () => {
    const badConfig = { linter_guard: { files: null } } as unknown as LinterGuardConfig;
    const input = makeHookInput('Edit', { file_path: '.prettierrc.json' });
    expect(() => checkLinterGuard(input, badConfig)).toThrow(TypeError);
  });

  test('empty files array returns null (no match)', () => {
    const emptyConfig: LinterGuardConfig = { linter_guard: { files: [] } };
    const input = makeHookInput('Edit', { file_path: '.prettierrc.json' });
    expect(checkLinterGuard(input, emptyConfig)).toBeNull();
  });
});

describe('loadLinterGuardConfig: cache behavior', () => {
  afterEach(() => {
    resetLinterGuardCache();
  });

  test('returns same object on repeated calls (cached)', () => {
    const first = loadLinterGuardConfig();
    const second = loadLinterGuardConfig();
    expect(first).toBe(second);
  });

  test('returns fresh object after resetLinterGuardCache', () => {
    const first = loadLinterGuardConfig();
    resetLinterGuardCache();
    const second = loadLinterGuardConfig();
    expect(first).not.toBe(second);
    expect(first).toEqual(second);
  });
});

describe('fail-closed: crash produces exit 2', () => {
  test('invalid JSON input causes exit 2 (not exit 1)', () => {
    const result = runHookScript('invalid json');
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('BLOCKED: linter guard crashed');
  });

  test('empty stdin causes exit 2', () => {
    const result = runHookScript('');
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('BLOCKED: linter guard crashed');
  });

  test('valid blocked command returns exit 2 with block message', () => {
    const input = JSON.stringify({
      tool_name: 'Write',
      tool_input: { file_path: '.prettierrc.json' },
    });
    const result = runHookScript(input);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(
      "BLOCKED: linter/formatter config file '.prettierrc.json' is protected",
    );
  });

  test('valid safe command returns exit 0', () => {
    const input = JSON.stringify({
      tool_name: 'Edit',
      tool_input: { file_path: 'src/app.ts' },
    });
    const result = runHookScript(input);
    expect(result.status).toBe(0);
  });
});

describe('assertSafeFilePath in runPreHook', () => {
  test('file_path with shell metachar $(cmd) causes exit 2', () => {
    const input = JSON.stringify({
      tool_name: 'Edit',
      tool_input: { file_path: '/tmp/$(whoami).txt' },
    });
    const result = runHookScript(input);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('unsafe file path');
  });

  test('file_path with backtick causes exit 2', () => {
    const input = JSON.stringify({
      tool_name: 'Write',
      tool_input: { file_path: '/tmp/`id`.txt' },
    });
    const result = runHookScript(input);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('unsafe file path');
  });

  test('safe file_path passes through', () => {
    const input = JSON.stringify({
      tool_name: 'Edit',
      tool_input: { file_path: 'src/app.ts' },
    });
    const result = runHookScript(input);
    expect(result.status).toBe(0);
  });
});
