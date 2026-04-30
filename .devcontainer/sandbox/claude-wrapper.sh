#!/bin/bash
# Wrapper that runs Claude Code inside a bwrap sandbox.
# Installed at ~/.claude-sandbox/bin/claude — PATH precedence ensures this
# wrapper is invoked instead of the real binary at ~/.local/bin/claude.
# All tools (Read, Edit, Write, Bash, Glob, Grep) operate within the
# restricted mount namespace, making sensitive files invisible to every tool.
set -euo pipefail

CLAUDE_REAL="$HOME/.local/bin/claude"
WORKSPACE="/workspace"

# Guard: ensure we are not accidentally calling ourselves.
# If readlink fails (file missing), REAL="" and the guard is skipped;
# the -x check below will catch the missing binary case.
SELF="$(readlink -f "$0")"
REAL="$(readlink -f "$CLAUDE_REAL" 2>/dev/null || true)"
if [[ "$SELF" == "$REAL" ]]; then
    echo "claude-wrapper: ERROR — wrapper and real binary resolve to the same path." >&2
    echo "The wrapper must be installed at a different location than the real binary." >&2
    echo "Expected: wrapper at ~/.claude-sandbox/bin/claude, real at ~/.local/bin/claude" >&2
    exit 1
fi

if [[ ! -x "$CLAUDE_REAL" ]]; then
    echo "claude-wrapper: ERROR — claude binary not found at $CLAUDE_REAL" >&2
    echo "Run: curl -fsSL https://claude.ai/install.sh | bash" >&2
    exit 1
fi

# shellcheck source=bwrap-common.sh
source "$(dirname "$SELF")/bwrap-common.sh"
build_bwrap_args

# No --unshare-pid: Claude Code manages child processes (MCP servers, subagents)
exec bwrap "${bwrap_args[@]}" -- "$CLAUDE_REAL" "$@"
