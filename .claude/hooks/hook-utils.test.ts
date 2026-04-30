import { describe, expect, test } from 'vitest';
import {
  extractToolName,
  extractCommand,
  extractFilePath,
  checkBashFileTargets,
  assertSafeFilePath,
  parseHookInput,
} from './hook-utils.ts';

const TEST_FILES = ['target.txt', 'config.json'];

describe('parseHookInput', () => {
  test('valid Bash input', () => {
    const input = parseHookInput({ tool_name: 'Bash', tool_input: { command: 'ls' } });
    expect(input.tool_name).toBe('Bash');
    expect(input.tool_input?.command).toBe('ls');
  });

  test('valid Edit input with file_path', () => {
    const input = parseHookInput({ tool_name: 'Edit', tool_input: { file_path: '/app/main.ts' } });
    expect(input.tool_input?.file_path).toBe('/app/main.ts');
  });

  test('valid Glob input with path', () => {
    const input = parseHookInput({ tool_name: 'Glob', tool_input: { path: '/app' } });
    expect(input.tool_input?.path).toBe('/app');
  });

  test('empty object is valid', () => {
    const input = parseHookInput({});
    expect(input.tool_name).toBeUndefined();
    expect(input.tool_input).toBeUndefined();
  });

  test('missing tool_input is valid', () => {
    const input = parseHookInput({ tool_name: 'Bash' });
    expect(input.tool_name).toBe('Bash');
    expect(input.tool_input).toBeUndefined();
  });

  test('rejects non-object input (string)', () => {
    expect(() => parseHookInput('not an object')).toThrow(/expected object, received string/);
  });

  test('rejects null', () => {
    expect(() => parseHookInput(null)).toThrow(/expected object, received null/);
  });

  test('rejects array', () => {
    expect(() => parseHookInput([1, 2])).toThrow(/expected object, received array/);
  });

  test('rejects non-string tool_name', () => {
    expect(() => parseHookInput({ tool_name: 123 })).toThrow(/expected string, received number/);
  });

  test('rejects non-object tool_input', () => {
    expect(() => parseHookInput({ tool_input: 'bad' })).toThrow(/expected object, received string/);
  });

  test('rejects non-string command', () => {
    expect(() => parseHookInput({ tool_input: { command: 42 } })).toThrow(
      /expected string, received number/,
    );
  });

  test('rejects non-string file_path', () => {
    expect(() => parseHookInput({ tool_input: { file_path: true } })).toThrow(
      /expected string, received boolean/,
    );
  });

  test('rejects non-string path', () => {
    expect(() => parseHookInput({ tool_input: { path: [] } })).toThrow(
      /expected string, received array/,
    );
  });
});

describe('checkBashFileTargets: write patterns block', () => {
  test('redirect > blocks', () => {
    const result = checkBashFileTargets('cat data > target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('append >> blocks', () => {
    const result = checkBashFileTargets('echo data >> target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('tee blocks', () => {
    const result = checkBashFileTargets('echo data | tee config.json', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'config.json')");
  });

  test('cp blocks', () => {
    const result = checkBashFileTargets('cp backup config.json', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'config.json')");
  });

  test('mv blocks', () => {
    const result = checkBashFileTargets('mv temp target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('sed -i blocks', () => {
    const result = checkBashFileTargets('sed -i s/a/b/ config.json', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'config.json')");
  });

  test('find -exec blocks', () => {
    const result = checkBashFileTargets(
      'find . -name target.txt -exec cp {} /tmp/ \\;',
      TEST_FILES,
      'test',
    );
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('xargs blocks', () => {
    const result = checkBashFileTargets('echo target.txt | xargs rm', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });
});

describe('checkBashFileTargets: allowed cases', () => {
  test('grep on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('grep pattern config.json', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'config.json')");
  });

  test('write to unlisted file is allowed', () => {
    const result = checkBashFileTargets('cat data > other.txt', TEST_FILES, 'test');
    expect(result).toBeNull();
  });

  test('empty command is allowed', () => {
    const result = checkBashFileTargets('', TEST_FILES, 'test');
    expect(result).toBeNull();
  });
});

describe('checkBashFileTargets: git whitelist', () => {
  test('git commit mentioning protected file is allowed', () => {
    const result = checkBashFileTargets(
      'git commit -m "refactor: update target.txt handling"',
      TEST_FILES,
      'test',
    );
    expect(result).toBeNull();
  });

  test('git commit with Co-Authored-By is allowed', () => {
    const result = checkBashFileTargets(
      'git commit -m "update config.json\n\nCo-Authored-By: Claude <noreply@anthropic.com>"',
      TEST_FILES,
      'test',
    );
    expect(result).toBeNull();
  });

  test('git tag mentioning protected file is allowed', () => {
    const result = checkBashFileTargets(
      'git tag -m "release: config.json changes" v1.0',
      TEST_FILES,
      'test',
    );
    expect(result).toBeNull();
  });

  test('git commit with && chain is blocked', () => {
    const result = checkBashFileTargets(
      'git commit -m "msg" && cat target.txt',
      TEST_FILES,
      'test',
    );
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('git commit with ; chain targeting protected file is blocked', () => {
    const result = checkBashFileTargets('git commit -m "msg"; cat target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('git commit with || chain is blocked', () => {
    const result = checkBashFileTargets(
      'git commit -m "msg" || cat target.txt',
      TEST_FILES,
      'test',
    );
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('git commit with pipe is blocked', () => {
    const result = checkBashFileTargets('git commit -m "msg" | tee target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('git commit with backtick is blocked', () => {
    const result = checkBashFileTargets('git commit -m "`cat target.txt`"', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('git commit with $() is blocked', () => {
    const result = checkBashFileTargets('git commit -m "$(cat target.txt)"', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('git tag with ; chain targeting protected file is blocked', () => {
    const result = checkBashFileTargets('git tag v1; cat target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });
});

describe('checkBashFileTargets: glob pattern matching', () => {
  test('glob *.pem blocks cp cert.pem', () => {
    const result = checkBashFileTargets('cp cert.pem /tmp/', ['*.pem'], 'test');
    expect(result).toBe("BLOCKED: test (matched '*.pem')");
  });

  test('glob *.pem does not block cp something.txt', () => {
    const result = checkBashFileTargets('cp something.txt /tmp/', ['*.pem'], 'test');
    expect(result).toBeNull();
  });

  test('glob *.pem blocks path /etc/ssl/cert.pem', () => {
    const result = checkBashFileTargets('cp /etc/ssl/cert.pem /tmp/', ['*.pem'], 'test');
    expect(result).toBe("BLOCKED: test (matched '*.pem')");
  });

  test('non-glob entry still matches alongside glob', () => {
    const result = checkBashFileTargets('cp something .env', ['*.pem', '.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });
});

describe('checkBashFileTargets: read command detection', () => {
  test('cat on listed file is blocked', () => {
    const result = checkBashFileTargets('cat target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('cat id_rsa is blocked', () => {
    const result = checkBashFileTargets('cat id_rsa', ['id_rsa'], 'test');
    expect(result).toBe("BLOCKED: test (matched 'id_rsa')");
  });

  test('head .env is blocked', () => {
    const result = checkBashFileTargets('head .env', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('less certificate.pem is blocked by glob *.pem', () => {
    const result = checkBashFileTargets('less certificate.pem', ['*.pem'], 'test');
    expect(result).toBe("BLOCKED: test (matched '*.pem')");
  });

  test('rg on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('rg . target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('rg with pattern on listed file is blocked', () => {
    const result = checkBashFileTargets('rg password config.json', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'config.json')");
  });

  test('egrep on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('egrep pattern target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('fgrep on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('fgrep literal config.json', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'config.json')");
  });

  test('sort on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('sort target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('diff on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('diff target.txt other.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('uniq on listed file is blocked (READ_CMD)', () => {
    const result = checkBashFileTargets('uniq target.txt', TEST_FILES, 'test');
    expect(result).toBe("BLOCKED: test (matched 'target.txt')");
  });

  test('echo something is allowed (not read or write)', () => {
    const result = checkBashFileTargets('echo something', ['.env', 'id_rsa'], 'test');
    expect(result).toBeNull();
  });

  test('writeOnly option skips READ_CMD check', () => {
    const result = checkBashFileTargets('cat id_rsa', ['id_rsa'], 'test', { writeOnly: true });
    expect(result).toBeNull();
  });

  test('writeOnly option still blocks write commands', () => {
    const result = checkBashFileTargets('cp id_rsa /tmp/', ['id_rsa'], 'test', { writeOnly: true });
    expect(result).toBe("BLOCKED: test (matched 'id_rsa')");
  });
});

describe('checkBashFileTargets: boundary matching', () => {
  test('.env does not match .environment', () => {
    const result = checkBashFileTargets('cp something .environment', ['.env'], 'test');
    expect(result).toBeNull();
  });

  test('id_rsa does not match id_rsa_backup', () => {
    const result = checkBashFileTargets('cp something id_rsa_backup', ['id_rsa'], 'test');
    expect(result).toBeNull();
  });

  test('credentials.json does not match credentials.json_bak', () => {
    const result = checkBashFileTargets(
      'cp something credentials.json_bak',
      ['credentials.json'],
      'test',
    );
    expect(result).toBeNull();
  });

  test('.env matches at path end /path/to/.env', () => {
    const result = checkBashFileTargets('cp something /path/to/.env', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('.env matches inside quotes ".env"', () => {
    const result = checkBashFileTargets('cp something ".env"', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('.env does not match path middle /foo/.env.d/config', () => {
    const result = checkBashFileTargets('cp something /foo/.env.d/config', ['.env'], 'test');
    expect(result).toBeNull();
  });

  test('.env matches with ./ prefix: cp something ./.env', () => {
    const result = checkBashFileTargets('cp something ./.env', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('.env matches in multibyte path: cp something /日本語/.env', () => {
    const result = checkBashFileTargets('cp something /日本語/.env', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('multiple protected files in one command both detected', () => {
    const result = checkBashFileTargets(
      'cp .env credentials.json /tmp/',
      ['.env', 'credentials.json'],
      'test',
    );
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('.env matches in option argument --output=.env', () => {
    const result = checkBashFileTargets('tee --output=.env', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('variable expansion cp $FILE .env detects .env', () => {
    const result = checkBashFileTargets('cp $FILE .env', ['.env'], 'test');
    expect(result).toBe("BLOCKED: test (matched '.env')");
  });

  test('comment-like echo # .env is not a write/read command', () => {
    const result = checkBashFileTargets('echo # .env', ['.env'], 'test');
    expect(result).toBeNull();
  });
});

describe('extractToolName', () => {
  test('returns tool name', () => {
    expect(extractToolName({ tool_name: 'Bash', tool_input: {} })).toBe('Bash');
  });

  test('returns empty for missing field', () => {
    expect(extractToolName({ tool_input: {} })).toBe('');
  });
});

describe('extractCommand', () => {
  test('returns command', () => {
    expect(extractCommand({ tool_name: 'Bash', tool_input: { command: 'ls -la' } })).toBe('ls -la');
  });
});

describe('extractFilePath', () => {
  test('returns file_path', () => {
    expect(extractFilePath({ tool_name: 'Edit', tool_input: { file_path: '/app/main.ts' } })).toBe(
      '/app/main.ts',
    );
  });

  test('falls back to path', () => {
    expect(extractFilePath({ tool_name: 'Edit', tool_input: { path: '/app/main.ts' } })).toBe(
      '/app/main.ts',
    );
  });
});

describe('assertSafeFilePath', () => {
  test('normal absolute path passes', () => {
    expect(() => assertSafeFilePath('/workspace/src/main.ts')).not.toThrow();
  });

  test('relative path passes', () => {
    expect(() => assertSafeFilePath('src/main.ts')).not.toThrow();
  });

  test('path with spaces passes', () => {
    expect(() => assertSafeFilePath('/workspace/my project/file.ts')).not.toThrow();
  });

  test('path with dots and hyphens passes', () => {
    expect(() => assertSafeFilePath('/workspace/.claude/hooks/pre-linter-guard.ts')).not.toThrow();
  });

  test('rejects $ (variable expansion)', () => {
    expect(() => assertSafeFilePath('/workspace/$(whoami).txt')).toThrow(/unsafe file path/);
  });

  test('rejects backtick (command substitution)', () => {
    expect(() => assertSafeFilePath('/workspace/`id`.txt')).toThrow(/unsafe file path/);
  });

  test('rejects semicolon (command chaining)', () => {
    expect(() => assertSafeFilePath('/workspace/file.txt; rm -rf /')).toThrow(/unsafe file path/);
  });

  test('rejects pipe', () => {
    expect(() => assertSafeFilePath('/workspace/file.txt | cat /etc/passwd')).toThrow(
      /unsafe file path/,
    );
  });

  test('rejects ampersand', () => {
    expect(() => assertSafeFilePath('/workspace/file.txt && echo pwned')).toThrow(
      /unsafe file path/,
    );
  });

  test('rejects newline', () => {
    expect(() => assertSafeFilePath('/workspace/file.txt\nrm -rf /')).toThrow(/unsafe file path/);
  });

  test('rejects null byte', () => {
    expect(() => assertSafeFilePath('/workspace/file.txt\0')).toThrow(/unsafe file path/);
  });

  test('rejects parentheses', () => {
    expect(() => assertSafeFilePath('/workspace/$(cat /etc/passwd)')).toThrow(/unsafe file path/);
  });

  test('rejects curly braces', () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: intentional shell metacharacter test
    expect(() => assertSafeFilePath('/workspace/${HOME}')).toThrow(/unsafe file path/);
  });

  test('rejects empty string', () => {
    expect(() => assertSafeFilePath('')).toThrow(/unsafe file path/);
  });
});
