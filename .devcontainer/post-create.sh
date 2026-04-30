#!/bin/bash
set -euo pipefail

# Persistence
# ディレクトリ永続化は compose.yml の volume subpath マウントで処理。
# Docker は volume subpath を root:root で作成するため ownership を修正。
sudo chown -R vscode:vscode ~/.codex ~/.claude ~/.ralph ~/.local/share/fish
# .claude.json は永続化済みの .claude/ 内に格納し symlink で参照。
if [ ! -f "$HOME/.claude/claude.json" ]; then
    echo "{}" >"$HOME/.claude/claude.json"
fi
ln -sf "$HOME/.claude/claude.json" "$HOME/.claude.json"

# Tool aliases
mkdir -p ~/.local/bin
[ -e ~/.local/bin/bat ] || ln -s /usr/bin/batcat ~/.local/bin/bat
[ -e ~/.local/bin/fd ] || ln -s "$(which fdfind)" ~/.local/bin/fd

# Fish
mkdir -p ~/.config/fish
cp .devcontainer/assets/config.fish ~/.config/fish/config.fish

# Starship
mkdir -p ~/.config
cp .devcontainer/assets/starship.toml ~/.config/starship.toml

# Zellij
mkdir -p ~/.config/zellij/layouts
cp .devcontainer/assets/zellij/config.kdl ~/.config/zellij/config.kdl
cp .devcontainer/assets/zellij/layouts/*.kdl ~/.config/zellij/layouts/

# GitHub (ADR-0060)
if [ -n "${GH_TOKEN:-}" ]; then
    _gh_token="$GH_TOKEN"
    unset GH_TOKEN
    echo "$_gh_token" | gh auth login --with-token --git-protocol https
    unset _gh_token
    echo "GitHub: gh auth login 完了（bwrap --unsetenv で環境変数は隔離されます）"
else
    echo "GitHub: 未認証。.env.local にGH_TOKENを設定してください。"
fi

# Shared todo (git-ignored, created only if absent)
[ -f /workspace/todo.md ] || cp .devcontainer/assets/todo.md /workspace/todo.md

# TypeScript Packages
pnpm install

# Lefthook
pnpm exec lefthook install

# Claude Code
curl -fsSL https://claude.ai/install.sh | bash
# Wrap claude in bwrap sandbox via PATH precedence
# Wrapper dir (~/.claude-sandbox/bin) comes before ~/.local/bin in PATH
# PATH priority is handled by remoteEnv in devcontainer.json
# .devcontainer/ is --ro-bind in bwrap, preventing sandbox escape
WRAPPER_DIR="$HOME/.claude-sandbox/bin"
mkdir -p "$WRAPPER_DIR"
ln -sf /workspace/.devcontainer/sandbox/bwrap-common.sh "$WRAPPER_DIR/bwrap-common.sh"
ln -sf /workspace/.devcontainer/sandbox/claude-wrapper.sh "$WRAPPER_DIR/claude"

# Codex (global install for terminal access via /usr/local/bin)
npm install -g @openai/codex@latest

# Claude HUD plugin (commit-pinned)
bash .devcontainer/setup-claude-hud.sh
