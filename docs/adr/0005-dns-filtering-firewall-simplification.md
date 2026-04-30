# DNSフィルタリングによるファイアウォール簡素化

<!-- https://github.com/adr/madr/blob/4.0.0/template/adr-template-minimal.md -->

## Context and Problem Statement

devcontainer のネットワーク制限として iptables + ipset による IP allowlist 方式を採用していたが、新ツール導入のたびにドメイン追加が必要で運用負荷（許可疲れ）が発生していた。約140行のスクリプトで GitHub API からの IP range 取得、個別ドメインの dig 解決、ipset 管理を行っており、保守性にも課題があった。

## Considered Options

- **Option A: 現行の ipset allowlist 方式を維持・拡張する** — ドメインリストを都度追加していく
- **Option B: Cloudflare for Families (1.1.1.2) による DNS フィルタリング + 最小限 iptables** — malware/phishing ドメインの DNS ブロックに委ね、iptables は DNS バイパス防止と標準ポート制限のみに絞る
- **Option C: プロキシサーバー (Squid 等) によるドメインベースフィルタリング** — HTTP(S) プロキシでドメイン単位の制御を行う

## Decision Outcome

Chosen option: "Option B: Cloudflare for Families による DNS フィルタリング + 最小限 iptables"。運用負荷を大幅に削減しつつ、prompt injection によるデータ窃取という主要脅威に対して十分な保護を提供できるため。

### Consequences

- Good, because スクリプトが約140行から約55行に簡素化され、保守性が向上する
- Good, because 新ツール導入時にドメイン追加が不要になり、運用負荷が解消される
- Good, because `ipset`, `aggregate` パッケージが不要になり、コンテナイメージが軽量化される
- Good, because Cloudflare の malware/phishing データベースが自動更新されるため、手動管理なしで保護が維持される
- Bad, because Cloudflare の判定に依存するため、ブロック対象の細かな制御ができない
- Bad, because IP 直接指定での接続は DNS フィルタリングをバイパスできる（iptables の標準ポート制限で緩和）
- Bad, because より厳密な監査要件には allowlist の併用が別途必要になる可能性がある
- Bad, because `iptables` は非推奨であり、後継の `nftables` への移行が将来的に必要になる可能性がある（現時点では devcontainer 基盤の Ubuntu 24.04 が iptables を引き続きサポートしている）

## Status

Accepted — DNS フィルタリングは ADR-0043 (bwrap + nftables) と併用で引き続き有効

## Date

2026-03-14
