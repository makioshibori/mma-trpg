#!/bin/bash
set -euo pipefail

CLAUDE_HUD_REPO="https://github.com/jarrodwatts/claude-hud.git"
CLAUDE_HUD_COMMIT="26e38decd762f1a2d31e6d83bf33193b3b293084" # v0.0.10
CLAUDE_HUD_DIR="$HOME/.claude/plugins/claude-hud"

# 既にpinned commitならスキップ
if [ -d "$CLAUDE_HUD_DIR/.git" ]; then
    current=$(git -C "$CLAUDE_HUD_DIR" rev-parse HEAD 2>/dev/null || echo "")
    if [ "$current" = "$CLAUDE_HUD_COMMIT" ]; then
        echo "claude-hud: already at ${CLAUDE_HUD_COMMIT:0:12}"
        exit 0
    fi
    echo "claude-hud: updating to ${CLAUDE_HUD_COMMIT:0:12}"
    rm -rf "$CLAUDE_HUD_DIR"
fi

git clone --no-checkout "$CLAUDE_HUD_REPO" "$CLAUDE_HUD_DIR"
git -C "$CLAUDE_HUD_DIR" checkout "$CLAUDE_HUD_COMMIT"

# コミットハッシュ検証
actual=$(git -C "$CLAUDE_HUD_DIR" rev-parse HEAD)
if [ "$actual" != "$CLAUDE_HUD_COMMIT" ]; then
    echo "ERROR: commit verification failed (expected $CLAUDE_HUD_COMMIT, got $actual)"
    rm -rf "$CLAUDE_HUD_DIR"
    exit 1
fi

# dist/index.js 存在確認
[ -f "$CLAUDE_HUD_DIR/dist/index.js" ] || {
    echo "ERROR: dist/index.js not found"
    exit 1
}

echo "claude-hud: installed at ${CLAUDE_HUD_COMMIT:0:12}"
