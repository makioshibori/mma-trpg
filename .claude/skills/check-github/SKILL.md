---
name: check-github
description: External tool/library troubleshooting. Use when a CLI tool, SDK, or dependency produces unexpected errors, version conflicts, or undocumented behavior. Checks GitHub issues and official docs before experiments. Scope — bug investigation and troubleshooting, not solution discovery (use search-first for that).
---

# /check-github — GitHub Issues & Docs First

ツールやライブラリの問題に遭遇したとき、ランダムな実験や strace の前に GitHub Issues と公式ドキュメントを確認するワークフロー。

## Trigger

Use this skill when:

- 外部ツール（tsc, eslint, docker, biome 等）が予期しないエラーを出す
- 環境変数やオプションの正しい設定方法が不明
- sandbox やコンテナ内で外部ツールが動作しない
- 「このツールは X をサポートしているか？」という疑問がある

## Anti-patterns

- `strace` や環境変数の総当たりで原因を探る
- 公式ドキュメントを読まずに推測で設定を変える
- 1 つのアプローチに固執して何度も retry する
- エラーメッセージを読まずに回避策を試す

## Workflow

```
┌──────────────────────────────────────────────┐
│  1. ERROR ANALYSIS                           │
│     エラーメッセージを正確に読み取る           │
│     ツール名・バージョンを特定する             │
├──────────────────────────────────────────────┤
│  2. GITHUB ISSUES (最優先)                    │
│     エラーメッセージで issue を検索            │
│     gh search issues "error message"          │
│     --repo owner/repo で絞り込む              │
├──────────────────────────────────────────────┤
│  3. OFFICIAL DOCS                            │
│     Context7 MCP または WebFetch で公式ドキュメ │
│     ントの該当セクションを確認                 │
├──────────────────────────────────────────────┤
│  4. ASSESS                                   │
│     ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│     │ Known    │  │ Config   │  │ Upstream │ │
│     │ fix exists│  │ option   │  │ bug, no  │ │
│     │ → apply  │  │ → set it │  │ fix yet  │ │
│     └──────────┘  └──────────┘  └──────────┘ │
├──────────────────────────────────────────────┤
│  5. EXPERIMENT (必要な場合のみ)               │
│     上記で解決しない場合に限り実験に進む       │
│     仮説を立ててから最小限のテストを行う       │
└──────────────────────────────────────────────┘
```

## Search Commands

### GitHub Issues 検索

```bash
# エラーメッセージで検索（特定リポジトリ）
gh search issues "Cannot find module" --repo microsoft/TypeScript --limit 10

# ラベルで絞り込み
gh search issues "noEmit" --repo microsoft/TypeScript --label bug --limit 10

# 最近の issue を確認
gh search issues "organizeImports" --repo biomejs/biome --sort updated --limit 5
```

### 公式ドキュメント確認

```
# Context7 MCP でライブラリドキュメントを取得
mcp__context7__resolve-library-id(libraryName: "biome")
mcp__context7__query-docs(libraryId: "/biomejs/biome", topic: "linter configuration")

# WebFetch で特定ページを取得
WebFetch(url: "https://biomejs.dev/reference/configuration/")
```

## Decision Matrix

| 調査結果                         | アクション                            |
| -------------------------------- | ------------------------------------- |
| issue に修正済みの回答がある     | 回答に従って修正                      |
| 公式ドキュメントに設定方法がある | ドキュメント通りに設定                |
| issue が open で upstream バグ   | ADR に記録し、workaround があれば適用 |
| issue も docs も該当なし         | 仮説を立てて最小限の実験に進む        |

## Examples

### Example 1: Biome の organizeImports 問題

```
Error: "The organizeImports action is not available"

1. gh search issues "organizeImports" --repo biomejs/biome
   → Issue #1234: organizeImports not working with certain config
   → Status: Fixed in v2.x

2. Context7 で biome organizeImports を確認
   → 設定方法がドキュメントに記載あり

3. 判定: 設定ミス → biome.json を修正
```

### Example 2: TypeScript コンパイラエラー

```
Error: "Cannot write file '/tmp/xxx.d.ts'"

1. gh search issues "Cannot write file tmp" --repo microsoft/TypeScript
2. 公式ドキュメントで tsconfig outDir/declarationDir を確認
3. 判定: 設定ミス → tsconfig.json を修正
```
