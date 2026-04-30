# ADR-0035: sandbox.network.allowedDomains によるBashネットワーク制御の追加

## Context

ADR-0034 で bwrap サンドボックスを有効化したが、`sandbox.network` セクションが未設定のため、Bash コマンド（curl, wget, git clone 等）からのネットワークアクセスは sandbox レベルでは制限されていなかった。

既存のネットワーク保護レイヤーは以下の通り:

| レイヤー                           | 制御対象                  | ホスト名レベル制御 | カバー範囲             |
| ---------------------------------- | ------------------------- | ------------------ | ---------------------- |
| nftables (OS)                      | ポート 80/443/22 のみ許可 | 不可               | 全プロセス             |
| DNS filtering (Cloudflare 1.1.1.2) | マルウェア/フィッシング   | ドメインブロック   | 全プロセス             |
| WebFetch permissions (tool)        | WebFetch のみ             | allowlist 方式     | WebFetch ツールのみ    |
| **sandbox.network (未設定)**       | **Bash 内の通信**         | **allowlist 方式** | **sandbox 内プロセス** |

**ギャップ**: nftables はポート 443 上のドメインを区別できない。WebFetch permissions は Bash の curl/wget をカバーしない。sandbox.network を追加すれば、Bash コマンドからのアクセス先を hostname レベルで制限できる。

### 動作確認テスト

`sandbox.network.allowedDomains` を設定した状態で以下のテストを実施した:

| テスト         | コマンド                   | 結果                                                      |
| -------------- | -------------------------- | --------------------------------------------------------- |
| 許可ドメイン   | `curl https://github.com`  | **200 OK** — アクセス成功                                 |
| 未許可ドメイン | `curl https://example.com` | **403 Forbidden** (`X-Proxy-Error: blocked-by-allowlist`) |

### sandbox ネットワークの動作メカニズム

Claude Code は sandbox 有効時に `localhost:3128` で HTTP プロキシを起動し、Bash コマンドの通信を `HTTP_PROXY`/`HTTPS_PROXY` 環境変数でこのプロキシ経由に強制する。動作は3段階:

1. Bash コマンドのトラフィックを `localhost:3128` プロキシ経由に強制
2. `allowedDomains` にあるドメインは自動許可
3. リストにないドメインはユーザーに許可/拒否を確認するプロンプトを表示

未許可ドメインへの CONNECT リクエストに対し、プロキシが `403 Forbidden` + `X-Proxy-Error: blocked-by-allowlist` ヘッダを返す。ユーザーがプロンプトで許可を選択した場合のみ通信が成立する。

## Decision

`.claude/settings.json` の `sandbox` セクションに `network.allowedDomains` を追加する。ドメインリストは `settings.local.json` の WebFetch 許可ドメインと一致させる。

```json
"sandbox": {
  "network": {
    "allowedDomains": [
      "github.com",
      "api.github.com",
      "raw.githubusercontent.com",
      "docs.anthropic.com",
      "code.claude.com",
      "pypi.org",
      "pypistats.org",
      "api.npmjs.org",
      "www.npmjs.com"
    ]
  }
}
```

nftables（ポート制限）と sandbox.network（ドメイン制限）は相補的であり、defense-in-depth として両方設定する。

## Consequences

### Positive

- Bash コマンドからのネットワークアクセスがドメインレベルで制限される
- WebFetch と Bash の両方で一貫したドメイン許可ポリシーが適用される
- 未許可ドメインへのアクセスはユーザー確認が必要になり、意図しない外部通信を防止できる
- nftables では不可能だったポート 443 上のドメイン区別が可能になる

### Negative

- プロキシ環境変数を無視するツール（低レベルソケット操作等）には効果がない
- 新しい外部サービスを利用する際、allowedDomains への追加が必要になる

### Alternatives Considered

- **nftables のみで運用**: ポート制限はできるがドメイン単位の制御ができないため、ポート 443 上の任意のホストにアクセス可能
- **WebFetch permissions のみで運用**: Bash コマンドの curl/wget/git clone 等をカバーできない
- **sandbox.network なしで bwrap のみ**: ファイルシステム保護は有効だがネットワーク保護が欠落する

## Status

Superseded by ADR-0043 — Claude Code sandbox を廃止し bwrap + nftables に移行したため、sandbox.network.allowedDomains 設定は不要

## Date

2026-03-19
