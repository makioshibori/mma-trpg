# devcontainerでdocker compose構成を維持する

<!-- https://github.com/adr/madr/blob/4.0.0/template/adr-template-minimal.md -->

## Context and Problem Statement

devcontainerのワークスペースマウントや永続化ボリュームの定義方法として、`devcontainer.json` の `workspaceMount` / `mounts` で完結させる方法と、`docker-compose.yml` で定義する方法がある。Claude Code公式リポジトリでは前者を採用しているが、本プロジェクトではどちらの方式を採用すべきか。

## Considered Options

- devcontainer.json単体構成（workspaceMount + mounts）
- docker compose構成を維持（compose.ymlでvolume定義）

## Decision Outcome

Chosen option: "docker compose構成を維持", because 具体的な開発を進める中でDB・キャッシュなどの追加サービスが必要になる可能性が高く、そのときにcompose.ymlを一から追加し直すよりも最初から存在する方が移行がスムーズであるため。

### Consequences

- Good, because 追加サービスが必要になった際にcompose.ymlへサービスを追加するだけで対応できる
- Good, because ボリューム定義がcompose.ymlに集約され、Docker Composeの標準的な管理方法に沿っている
- Bad, because 単一コンテナ構成としてはdevcontainer.json単体より若干冗長になる

## Status

Accepted

## Date

2026-03-13
