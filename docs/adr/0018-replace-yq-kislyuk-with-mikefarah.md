# ADR-0018: yq を kislyuk/yq (Python) から mikefarah/yq (Go) に置換

## Context

devcontainer で `apt install yq` により導入していた yq は kislyuk/yq (Python 製) であり、内部的に YAML を JSON に変換して jq に渡すラッパーに過ぎない。Python 起動オーバーヘッドと jq 依存があり、単体での YAML 処理性能が低い。

一方、mikefarah/yq (Go 製) は独自エンジンで YAML を直接処理するスタンドアロンバイナリであり、GitHub Stars 12k+ と活発にメンテされている。両者は同じ `yq` コマンド名を持つが全く別のプロジェクトであり、apt パッケージと GitHub Releases で提供元が異なるため混乱が生じやすい。

data-processing スキルのドキュメントは既に mikefarah/yq の構文 (`.key` 記法、`-i`、`eval-all`、`-o json`、`-P` 等) で記載されていた。

## Decision

apt パッケージの yq (kislyuk/yq) を削除し、mikefarah/yq を GitHub Releases からバイナリダウンロードで導入する。インストールパターンは既存の shfmt と同じ `ARG + curl` 方式を採用する。

```dockerfile
ARG YQ_VERSION=4.52.4
RUN curl -fsSL "https://github.com/mikefarah/yq/releases/download/v${YQ_VERSION}/yq_linux_amd64" \
    -o /usr/local/bin/yq && chmod +x /usr/local/bin/yq
```

## Consequences

### Positive

- Go 単一バイナリにより起動・処理が高速化
- jq / Python への依存が不要になる
- バージョンが `ARG` で明示的にピン留めされ、再現性が向上
- 既存の data-processing スキルドキュメントがそのまま動作する

### Negative

- apt の自動アップデート対象外になるため、バージョン更新は手動で `ARG` を変更する必要がある
- jq 構文と mikefarah/yq 構文は似ているが微妙に異なるため、jq 経験者は構文差に注意が必要

### Alternatives Considered

- **kislyuk/yq を継続利用**: jq 構文がそのまま使える利点はあるが、Python ラッパーのオーバーヘッドと jq 依存が残る
- **yq を廃止し jq + 軽量 YAML→JSON 変換のみ使用**: 明示的だが、YAML の in-place 編集やマージ等の高度な操作が煩雑になる

## Status

Accepted

## Date

2026-03-19
