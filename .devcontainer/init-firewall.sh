#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# ホストネットワーク検出（バリデーション付き）
# ip route show default の出力例: "default via 172.18.0.1 dev eth0"
# → awk で3番目のフィールド (172.18.0.1) を抽出
HOST_IP=$(ip route show default | awk 'NR==1 {print $3}')
if [[ ! "$HOST_IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "ERROR: could not detect host IP from default route" >&2
    exit 1
fi
# 末尾オクテットを 0/24 に置換: 172.18.0.1 → 172.18.0.0/24
HOST_NETWORK=$(echo "$HOST_IP" | sed "s/\.[0-9]*$/.0\/24/")

nft -D HOST_NETWORK="$HOST_NETWORK" -f "$SCRIPT_DIR/firewall.nft"

echo "Firewall configuration complete (nftables)"
