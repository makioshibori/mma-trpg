import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { HookInput } from './hook-utils.ts';
import { linterGuardConfigSchema, type LinterGuardConfig } from './pre-linter-guard.ts';

/**
 * テスト用の HookInput を構築
 */
export function makeHookInput(toolName: string, toolInput: Record<string, unknown>): HookInput {
  return {
    tool_name: toolName,
    tool_input: toolInput as HookInput['tool_input'],
  };
}

/**
 * テスト用の linter-guard-patterns.json 設定を読み込む
 */
export function loadTestLinterGuardConfig(): LinterGuardConfig {
  const configPath = resolve(import.meta.dirname, 'linter-guard-patterns.json');
  const text = readFileSync(configPath, 'utf-8');
  return linterGuardConfigSchema.parse(JSON.parse(text));
}

/**
 * lefthook.yml で指定された hook グループが skip: true かどうかを返す。
 * lefthook が一時無効化されている間、該当テストを test.skip するために使用。
 */
export function isLefthookSkipped(hookName: string): boolean {
  const configPath = resolve(import.meta.dirname, '../../lefthook.yml');
  const content = readFileSync(configPath, 'utf-8');
  // "hookName:\n  skip: true" パターンにマッチ
  const re = new RegExp(`^${hookName}:\\s*\\n\\s+skip:\\s*true`, 'm');
  return re.test(content);
}
