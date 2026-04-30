---
name: network-debug
description: Network debugging with dig/nslookup and iptables/nftables — DNS resolution, firewall rules, connectivity troubleshooting. Use when diagnosing network or DNS problems. ネットワーク問題の調査を依頼されたときに使用する。
---

# Network Debug

DNS調査とファイアウォール設定のパターン。

## When to Activate

- DNS名前解決の調査を依頼されたとき
- ファイアウォールルールの確認・設定を依頼されたとき
- ネットワーク接続問題のトラブルシューティング

## 環境情報

- このdevcontainerは `CAP_NET_ADMIN` が付与されている（compose.yml）
- DNS: Cloudflare for Families (1.1.1.2 / 1.0.0.2)

## DNS調査 (`dig`)

```bash
# 基本クエリ (Aレコード)
dig example.com

# 短縮出力
dig +short example.com

# レコードタイプ指定
dig example.com A          # IPv4
dig example.com AAAA       # IPv6
dig example.com MX         # メール
dig example.com NS         # ネームサーバー
dig example.com TXT        # テキスト (SPF, DKIM等)
dig example.com CNAME      # エイリアス
dig example.com SOA        # 権威情報

# 特定DNSサーバー指定
dig @8.8.8.8 example.com
dig @1.1.1.1 example.com

# 逆引き
dig -x 93.184.216.34

# 委任チェーン追跡
dig +trace example.com

# 全レコード取得
dig example.com ANY +short

# バッチクエリ
dig +short example.com example.org example.net
```

## DNS調査 (`nslookup`)

```bash
# 基本
nslookup example.com

# サーバー指定
nslookup example.com 8.8.8.8

# レコードタイプ指定
nslookup -type=MX example.com
```

## nftables (`nft`)

nftables はこのdevcontainerの推奨ファイアウォール。

```bash
# 現在のルール一覧
nft list ruleset

# テーブル作成
nft add table inet filter

# チェーン作成
nft add chain inet filter input '{ type filter hook input priority 0; policy accept; }'
nft add chain inet filter output '{ type filter hook output priority 0; policy accept; }'

# ルール追加
nft add rule inet filter input tcp dport 80 accept
nft add rule inet filter input tcp dport 443 accept
nft add rule inet filter input ct state established,related accept

# 特定IPブロック
nft add rule inet filter input ip saddr 192.168.1.100 drop

# ポートレンジ
nft add rule inet filter input tcp dport 8000-9000 accept

# ルール削除 (ハンドル番号で指定)
nft -a list chain inet filter input    # ハンドル番号確認
nft delete rule inet filter input handle 42

# ルールセットのフラッシュ
nft flush ruleset
```

## iptables (レガシー)

nftables が使えない場合のフォールバック。

```bash
# ルール一覧
iptables -L -n -v
iptables -L -n --line-numbers

# ルール追加
iptables -A INPUT -p tcp --dport 80 -j ACCEPT
iptables -A INPUT -s 192.168.1.0/24 -j ACCEPT

# ルール削除
iptables -D INPUT -p tcp --dport 80 -j ACCEPT
iptables -D INPUT 3    # 行番号指定

# 特定ポートブロック
iptables -A INPUT -p tcp --dport 8080 -j DROP

# 状態追跡
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
```

## トラブルシューティング手順

1. 名前解決の確認: `dig +short <hostname>` で解決するか
2. DNSサーバー比較: `dig @1.1.1.1` vs `dig @8.8.8.8` で差異があるか
3. ファイアウォール確認: `nft list ruleset` でブロックルールがないか
4. 到達性確認: `curl -v` や `wget` で接続テスト
