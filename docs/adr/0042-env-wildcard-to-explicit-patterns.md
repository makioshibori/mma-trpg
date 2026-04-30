# ADR-0042: .env.\* ワイルドカードを個別パターンに置換

## Context

`settings.json` の `sandbox.filesystem.denyRead`/`denyWrite` および `permissions.deny` に `".env.*"` ワイルドカードパターンが設定されていた。このパターンは `.env.local` や `.env.production` などの秘密情報ファイルをブロックする意図だったが、秘密情報を含まない `.env.example`、`.env.sample`、`.env.development`、`.env.test` なども一律ブロックしてしまい、開発時に参照できない問題が発生していた。

## Decision

`".env.*"` ワイルドカードを廃止し、実際にブロックすべきファイルのみ個別に列挙する。

対象エントリ（denyRead / denyWrite / permissions.deny の各セクション共通）:

- `.env.local`
- `.env.production`
- `.env.staging`
- `.env.*.local`

`.env.*.local`（例: `.env.development.local`）はワイルドカードだが、`.local` サフィックスはローカル秘密情報を格納する慣習であり、ブロック対象として妥当と判断した。

## Consequences

### Positive

- `.env.example` / `.env.sample` / `.env.template` が読めるようになり、開発者がテンプレートを参照可能になった
- `.env.development` / `.env.test` が読めるようになり、ローカル開発・テスト環境設定を確認可能になった
- ブロック対象が明示的になり、何が保護されているか一目で分かるようになった

### Negative

- 新たな秘密情報ファイルパターン（例: `.env.secrets`）を追加する場合、手動でエントリを追加する必要がある
- エントリ数が増加し、設定ファイルがやや冗長になった

### Alternatives Considered

- **ワイルドカード維持 + allowRead で例外追加**: `.env.example` 等を allowRead に追加する方法。deny が優先される実装の場合に機能しないリスクがあり、不採用
- **`.env.secret.*` のような命名規約に変更**: 既存の慣習（`.env.local`, `.env.production`）と乖離するため不採用

## Status

Superseded by ADR-0059

## Date

2026-03-19
