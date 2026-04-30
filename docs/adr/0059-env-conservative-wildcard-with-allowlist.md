# ADR-0059: .env ワイルドカード維持と allowlist 方式

## Context

ADR-0042 は `.env.*` ワイルドカードを廃止し、ブロック対象を `.env.local`, `.env.production`, `.env.staging`, `.env.*.local` に限定する決定だった。これにより `.env.development`, `.env.test` 等が読めるようになる想定だった。

しかし実態調査の結果、フレームワークの理想と実運用に大きな乖離があることが判明した:

- Next.js 等は「`.env.development` は共有設定用、秘密情報は `.env.development.local` へ」と推奨するが、実際には開発者が `.env.development` にクラウド認証情報やAPIキーを格納するケースが常態化している
- セキュリティツール（GitGuardian, Gitleaks, TruffleHog）は全 `.env` バリアントをスキャン対象として扱う
- GitGuardian は2024年に GitHub 上で3900万件の秘密情報を検出しており、.env ファイルが主要な漏洩経路
- Next.js 自身の `create-next-app` テンプレートも実際には全 `.env` ファイルを `.gitignore` に含めている

ADR-0042 の明示列挙方式は bwrap-common.sh に未実装のまま残っていた。

## Decision

ADR-0042 の明示列挙方式を採用せず、`.env.*` ワイルドカードを維持する。安全なテンプレートファイルのみ allowlist で通す。

ブロック対象（SENSITIVE_FILE_PATTERNS）:

- `.env` — ベースファイル
- `.env.*` — 全バリアント（ワイルドカード）

allowlist（SCAN_EXCLUDE_FILES）:

- `.env.example`
- `.env.sample`
- `.env.template`

原則: **デフォルトブロック、明示的に安全なもののみ許可**。新しい `.env.*` パターンが現れた場合、自動的にブロックされる。

## Consequences

### Positive

- 未知の `.env.*` パターンが自動的にブロックされ、漏洩リスクが最小化される
- セキュリティツールの扱いと一致し、混乱が減る
- allowlist は安全なテンプレートファイルのみで、判断が明確

### Negative

- `.env.development`, `.env.test` を参照したい場合は allowlist への追加が必要
- フレームワークの推奨する `.env.development`（共有設定）+ `.env.development.local`（秘密）の分離パターンが使えない

### Alternatives Considered

- **ADR-0042 の明示列挙方式をそのまま実装**: `.env.local`, `.env.production`, `.env.staging`, `.env.*.local` のみブロック。フレームワーク理想に沿うが、実運用で秘密情報が `.env.development` 等に混入するリスクを許容することになる
- **全 `.env.*` ブロック、allowlist なし**: 最も厳格だが `.env.example` も読めなくなり、開発体験を著しく損なう

## Status

Accepted — supersedes ADR-0042

## Date

2026-03-24
