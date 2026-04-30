# ADR-0061: Claude Code OAuth ログインの devcontainer 内動作不良と回避策

## Context

VS Code devcontainer (WSL2) 内で `claude auth login` を実行すると、VS Code の `browser.sh` ヘルパー（`$BROWSER` 環境変数）経由で Windows 側ブラウザが自動で開くが、認証ページのボタンをクリックしても無反応になる。ターミナルに表示される `https://platform.claude.com/oauth/code/callback?code=xxx` を Ctrl+click で開き直すと、同様に見えるページが開き、今度はボタンが正常に動作して認証コードが表示される。

bwrap サンドボックス導入前から存在する問題であり、サンドボックスは無関係。

### 切り分け結果

エフェメラルポート（OS 自動割当の一時ポート）にコンテナ内で HTTP サーバーを起動し、`$BROWSER` 経由でブラウザを開いてアクセスする検証を行った結果、ポート転送は正常に動作した。これにより、VS Code のポートフォワーディングやnftables ファイアウォールは原因ではないことが確認された。

問題は Claude Code の OAuth ページ固有であり、以下が推定される:

- HTTPS ページ (platform.claude.com) から HTTP localhost へのコールバック時の mixed content blocking
- OAuth ページ内の JavaScript が localhost コールバックサーバーとの通信に失敗して黙殺している
- `$BROWSER` ヘルパー経由のブラウザ起動と VS Code ターミナル Ctrl+click で開かれるブラウザタブの挙動差異

## Decision

upstream issue（Claude Code 本体の OAuth 実装）として扱い、devcontainer 側の恒久的な修正は行わない。

回避策として、ログイン時にブラウザ自動起動を抑制し、ターミナルに表示される URL を Ctrl+click で開く方法を採用する:

```bash
env BROWSER= claude auth login
```

または fish abbreviation:

```fish
abbr -a claude-login 'env BROWSER= claude auth login'
```

`otherPortsAttributes` 等の devcontainer.json 変更は、ポート転送が正常であることが確認されたため不要。

## Consequences

### Positive

- devcontainer 設定の変更が不要（upstream 修正時に自然解消）
- 回避策は `BROWSER=''` の1行で済み、副作用がない
- 問題の切り分けが完了しており、将来同様の問題が発生した際の診断に活用できる

### Negative

- ログイン時にひと手間（Ctrl+click）が必要
- upstream が修正されるまでの一時的な不便が残る

### Alternatives Considered

- **`otherPortsAttributes` を devcontainer.json に追加**: エフェメラルポートの自動転送を有効化する案。検証の結果ポート転送は既に正常動作しており、効果がないため不採用
- **`claude-wrapper.sh` で `login` サブコマンドを検出して bwrap バイパス**: bwrap が原因ではないことが判明したため不採用
- **fish abbreviation を config.fish に恒久追加**: 一時的な問題に対して設定ファイルへの変更は過剰。必要なユーザーがシェルで直接設定すれば十分

## Status

Accepted

## Date

2026-03-24
