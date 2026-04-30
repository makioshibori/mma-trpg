#!/usr/bin/env tsx
// コードの問題は設定変更ではなくコード修正で解決すべき

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as z from 'zod';
import {
  runPreHook,
  extractToolName,
  extractCommand,
  extractFilePath,
  checkBashFileTargets,
  type HookInput,
} from './hook-utils.ts';

export const linterGuardConfigSchema = z.object({
  linter_guard: z.object({
    files: z.array(z.string()),
  }),
});

export type LinterGuardConfig = z.infer<typeof linterGuardConfigSchema>;

const HOOK_DIR = import.meta.dirname;
const LINTER_GUARD_CONFIG_FILE = resolve(HOOK_DIR, 'linter-guard-patterns.json');

let _cachedLinterGuardConfig: LinterGuardConfig | null = null;

export function loadLinterGuardConfig(): LinterGuardConfig {
  if (_cachedLinterGuardConfig) return _cachedLinterGuardConfig;
  const text = readFileSync(LINTER_GUARD_CONFIG_FILE, 'utf-8');
  _cachedLinterGuardConfig = linterGuardConfigSchema.parse(JSON.parse(text));
  return _cachedLinterGuardConfig;
}

export function resetLinterGuardCache(): void {
  _cachedLinterGuardConfig = null;
}

export function checkLinterGuard(input: HookInput, linterConfig: LinterGuardConfig): string | null {
  const toolName = extractToolName(input);

  if (toolName === 'Bash') {
    const cmd = extractCommand(input);
    if (!cmd) return null;
    return checkBashFileTargets(
      cmd,
      linterConfig.linter_guard.files,
      'Bash command targets protected config file',
      { writeOnly: true },
    );
  }

  const filePath = extractFilePath(input);
  if (!filePath) return null;

  for (const pattern of linterConfig.linter_guard.files) {
    if (filePath.includes(pattern)) {
      return `BLOCKED: linter/formatter config file '${filePath}' is protected (matched '${pattern}'). Fix the code, not the config.`;
    }
  }

  return null;
}

if (process.argv[1]?.includes('pre-linter-guard')) {
  await runPreHook('linter guard', (input) => {
    const linterConfig = loadLinterGuardConfig();
    return checkLinterGuard(input, linterConfig);
  });
}
