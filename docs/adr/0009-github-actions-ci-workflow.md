# ADR-0009: GitHub Actions CI Workflow

## Context

現在、コード品質チェックはlefthookによるpre-commitフックでのみ実行されている。
しかし、この仕組みではフック未設定の環境やフォークからのPRに対して品質チェックが機能しない。
push/PR時にも同等のチェックを自動実行する仕組みが必要である。

## Decision

GitHub Actionsで単一ジョブ `lint-and-test` のCIワークフローを追加する。

- **Runner**: `ubuntu-24.04`（devcontainerのベースイメージと一致）
- **トリガー**: 全ブランチへのpush、および全ブランチへのpull_request
- **チェック内容**: shfmt, shellcheck, markdownlint, biome, bats（lefthookと同等のツール群をチェックモードで実行）
- **ジョブ構成**: 軽量リポジトリのため単一ジョブとし、複数ジョブ分割によるランナー起動オーバーヘッド（各30-60秒）を回避

lefthookではfix/writeモードで実行されるツールを、CIではcheck/diffモードで実行する（`shfmt -d`, `biome check`（`--write`なし）, `markdownlint-cli2`（`--fix`なし））。

## Consequences

### Positive

- フック未設定の環境やフォークからのPRでも品質チェックが担保される
- lefthookと同じツール・バージョンを使用するため、ローカルとCIの結果が一致する
- 単一ジョブ構成によりランナー起動コストを最小化

### Negative

- shfmtはaptで提供されないため、GitHubリリースからバイナリを直接取得する必要がある（バージョン更新時にDockerfileとci.ymlの2箇所を修正する必要あり）
- ワークフローファイルのpushには `workflow` スコープ付きPATが必要

### Alternatives Considered

- **ジョブ分割（lint / test 別ジョブ）**: 並列実行で高速化できるが、各ジョブ30-60秒のランナー起動オーバーヘッドが発生し、軽量リポジトリでは総実行時間が増加する
- **super-linter等の統合linterアクション**: 設定の柔軟性が低く、lefthookとのツール・バージョン一致が困難
- **devcontainerをCIで利用**: セットアップ時間が長く、CIには過剰

## Status

Accepted

## Date

2026-03-14
