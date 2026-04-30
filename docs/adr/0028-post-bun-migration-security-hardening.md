# ADR-0028: Bun移行後のセキュリティギャップ修正

## Context

ADR-0023 / ADR-0024 で hook スクリプトを bash+jq から Bun TypeScript へ移行し、ランタイムを pnpm から Bun へ切り替えた。移行後のセキュリティレビューにより、以下のギャップが発見された:

1. **deny リストの不足**: Bun 固有の eval 亜種 (`bun -p`, `bun --print`, `bun exec`) が未登録。また `perl -e`, `ruby -e`, `dash -c`, `fish -c`, `awk ENVIRON` 等のインストール済みランタイム/ツールも未カバー
2. **`/proc/self/environ` の代替読み取り**: `cat` / `strings` のみブロックしていたが、`od`, `base64`, `hexdump`, `tr` 等でも読み取り可能
3. **シェルインジェクション**: `post-tool-lint.ts` で `{file}` をエスケープなしで `bash -c` に渡しており、メタ文字を含むファイル名で意図しない動作の可能性
4. **ReDoS リスク**: `hook-patterns.json` の正規表現パターンに対する安全性検証が未実施
5. **force-push 亜種**: `git push --force-with-lease` / `--force-if-includes` が destructive_commands パターンに未登録
6. **絶対パスバイパス**: `/usr/bin/perl -e` 等の絶対パス呼び出しで deny パターンを回避可能

## Decision

以下の多層的な修正を適用する:

### settings.json deny リスト拡張

- **Bun eval 亜種**: `bun -p*`, `bun --print*`, `bun exec*` を追加
- **node print**: `node -p*`, `node --print*` を追加
- **perl**: `perl -e*`, `perl -E*` および絶対パス版を追加
- **ruby**: `ruby -e*` および絶対パス版を追加
- **python -m**: `python* -m *`, `python3* -m *` を追加（`-m timeit` 等によるコード実行防止）
- **dash / fish**: `dash -c*`, `fish -c*` および絶対パス版を追加
- **awk**: `*awk*ENVIRON*`, `*mawk*ENVIRON*`, `*nawk*ENVIRON*` を追加
- **/proc/\*/environ**: `od`, `base64`, `hexdump`, `tr`, リダイレクト `<` に加え `Read` ツールも deny
- **変数ブレース展開**: `echo ${GH_TOKEN*` 等を追加
- **set / printenv (引数なし)**: `Bash(set)`, `Bash(printenv)` を追加
- **絶対パス対応**: 主要ランタイムの `*/command` パターンを追加

### hook-patterns.json 修正

- `destructive_commands` の force-push パターンに `--force-with-lease` / `--force-if-includes` を追加
- `exec_patterns` のシェルリストに `fish` を追加

### post-tool-lint.ts シェルインジェクション防止

- `hook-utils.ts` に `shellEscape()` 関数を追加（シングルクォートラッピング方式）
- `post-tool-lint.ts` で `{file}` 置換前にファイルパスをエスケープ

### ReDoS 安全性検証

- `safe-regex2` を devDependencies に追加
- `hook-utils.test.ts` に全正規表現パターンの ReDoS 安全性テストを追加
- adversarial 入力に対する 50ms 以内完了テストを追加

## Consequences

### Positive

- Bun 移行で生じた eval バイパスのギャップを閉鎖
- インストール済み全ランタイム（perl, ruby, dash, fish, awk）の inline コード実行を deny
- `/proc/self/environ` の読み取りを多層的にブロック
- ファイルパスのシェルインジェクションを防止
- 正規表現パターン追加時の ReDoS リスクを CI で自動検証
- force-push の全亜種をブロック

### Negative

- deny リストが 43 → 96 エントリに増加し、保守コストが上昇
- deny リストは本質的に不完全（新しいランタイムやツール追加時に再レビューが必要）
- `shellEscape()` により lint コマンドのファイルパスがシングルクォートで囲まれるため、パス内にシングルクォートを含むファイルの扱いが若干複雑になる

### Alternatives Considered

- **allowlist-only アプローチ**: Bash コマンドを許可リストのみで制御する方式。最も安全だが、開発者の利便性を大きく損なうため不採用
- **シェルを介さない直接実行**: `post-tool-lint.ts` で `Bun.spawn` の引数配列にファイルパスを直接渡す方式。lint ツールごとにコマンド分解が必要でテンプレートの柔軟性が失われるため、`shellEscape` 方式を採用

## Status

Superseded by ADR-0055 — プロセス全体を bwrap ラップし permissions.deny を 130→60 に削減。Bun 前提の記述も ADR-0045 で撤回済み

## Date

2026-03-19
