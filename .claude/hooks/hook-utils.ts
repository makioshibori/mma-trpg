import { readFileSync } from 'node:fs';
import * as z from 'zod';

export const hookInputSchema = z.object({
  tool_name: z.string().optional(),
  tool_input: z
    .object({
      /** Bash tool のコマンド文字列 */
      command: z.string().optional(),
      /** Edit/Write tool のファイルパス */
      file_path: z.string().optional(),
      /** Read/Glob tool のパス (Claude Code はツールによりフィールド名が異なる) */
      path: z.string().optional(),
    })
    .optional(),
});

export type HookInput = z.infer<typeof hookInputSchema>;

export function parseHookInput(raw: unknown): HookInput {
  return hookInputSchema.parse(raw);
}

export function readStdin(): HookInput {
  const text = readFileSync(0, 'utf-8');
  return parseHookInput(JSON.parse(text));
}

export function extractToolName(input: HookInput): string {
  return input.tool_name ?? '';
}

export function extractCommand(input: HookInput): string {
  return input.tool_input?.command ?? '';
}

export function extractFilePath(input: HookInput): string {
  return input.tool_input?.file_path ?? input.tool_input?.path ?? '';
}

// ファイルパス安全性チェック

/**
 * ファイルパスにシェルメタ文字が含まれていないことを検証する。
 * spawnSync の配列形式ではインジェクションは発生しないが、
 * 将来の変更で文字列形式に変わった場合のフェイルセーフとして機能する。
 * @throws Error パスが安全でない場合
 */
const SHELL_META = /[\0\n\r$`|;&(){}<>]/;

export function assertSafeFilePath(filePath: string): void {
  if (!filePath || SHELL_META.test(filePath)) {
    throw new Error(`unsafe file path: ${JSON.stringify(filePath)}`);
  }
}

const WRITE_CMD =
  /(>\s*|>>\s*|\btee\b|\bcp\b|\bmv\b|\bsed\s+-[a-zA-Z]*i|\bxargs\b|\bfind\b.*-exec\b)/;
const READ_CMD =
  /\b(cat|less|more|head|tail|strings|xxd|hexdump|base64|openssl|rg|grep|egrep|fgrep|sort|diff|uniq)\b/;
const GIT_MSG = /^\s*git\s+(commit|tag)\b/;
const CHAIN_OP = /[;&|`]|\$\(/;

/**
 * ファイル名がコマンド文字列中に独立して出現するか判定する。
 * ファイル名の後に単語構成文字・ドット・ハイフンが続く場合は
 * 別のファイル名の一部とみなしマッチしない（fail-closed ポリシー）。
 */
function containsFileName(cmd: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`${escaped}(?![\\w.\\-])`);
  return re.test(cmd);
}

/**
 * glob パターン (例: "*.pem") を正規表現に変換する。
 * * は空白・スラッシュ以外の0文字以上にマッチし、末尾に境界チェックを付加する。
 */
function globToRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^\\s/]*');
  return new RegExp(`${escaped}(?![\\w.\\-])`);
}

/**
 * Bash コマンドが書き込み/読み取り系パターンを含み、かつ指定ファイルを対象としているかチェック
 * @param options.writeOnly true の場合、WRITE_CMD のみチェック（READ_CMD をスキップ）
 * @returns "BLOCKED: ..." メッセージ or null (許可)
 */
export function checkBashFileTargets(
  cmd: string,
  files: readonly string[],
  msgPrefix: string,
  options?: { writeOnly?: boolean },
): string | null {
  if (GIT_MSG.test(cmd) && !CHAIN_OP.test(cmd)) return null;
  const isWrite = WRITE_CMD.test(cmd);
  const isRead = !options?.writeOnly && READ_CMD.test(cmd);
  if (!isWrite && !isRead) return null;

  for (const name of files) {
    if (name.includes('*')) {
      const re = globToRegex(name);
      if (re.test(cmd)) {
        return `BLOCKED: ${msgPrefix} (matched '${name}')`;
      }
    } else {
      if (containsFileName(cmd, name)) {
        return `BLOCKED: ${msgPrefix} (matched '${name}')`;
      }
    }
  }

  return null;
}

export function block(message: string): never {
  console.error(message);
  console.error(
    '>>> STOP: Do not attempt workarounds. Use /hook-handoff to hand off this task to the human. <<<',
  );
  process.exit(2);
}

/**
 * PreToolUse hook の共通実行パターン。
 * stdin → check → block or pass。fail-closed (クラッシュ時 exit 2)。
 */
export async function runPreHook(
  hookName: string,
  check: (input: HookInput) => string | null | Promise<string | null>,
): Promise<void> {
  try {
    const input = readStdin();
    const filePath = extractFilePath(input);
    if (filePath) assertSafeFilePath(filePath);
    const result = await check(input);
    if (result) block(result);
  } catch (e) {
    console.error(`BLOCKED: ${hookName} crashed — ${e}`);
    process.exit(2);
  }
}
