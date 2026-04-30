#!/usr/bin/env tsx
// fail-open: クラッシュ時は exit 0（ツール使用後のため、ブロックしても意味がない）

import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { readStdin, extractFilePath, assertSafeFilePath } from './hook-utils.ts';

if (process.argv[1]?.includes('post-tool-lint')) {
  try {
    const input = readStdin();
    const filePath = extractFilePath(input);
    if (!filePath) process.exit(0);
    assertSafeFilePath(filePath);

    if (!existsSync(filePath)) process.exit(0);

    spawnSync('pnpm', ['exec', 'lefthook', 'run', 'post-tool-fix', '--file', filePath], {
      stdio: 'ignore',
      env: { ...process.env, LEFTHOOK_OUTPUT: 'false' },
    });

    const check = spawnSync(
      'pnpm',
      ['exec', 'lefthook', 'run', 'post-tool-check', '--file', filePath],
      {
        env: { ...process.env, LEFTHOOK_OUTPUT: 'execution_out' },
      },
    );
    if (check.status === 0) process.exit(0);

    let diag = ((check.stdout?.toString() ?? '') + (check.stderr?.toString() ?? '')).trim();

    if (!diag) process.exit(0);

    const lines = diag.split('\n');
    if (lines.length > 40) {
      diag = lines.slice(0, 40).join('\n');
    }

    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PostToolUse',
          additionalContext: diag,
        },
      }),
    );
  } catch (e) {
    console.error(`post-tool-lint error (ignored): ${e}`);
    process.exit(0);
  }
}
