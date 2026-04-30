#!/bin/bash
# Common bwrap mount definitions and sensitive file hiding logic.
# Sourced by claude-wrapper.sh (production) and bwrap-common.bats (tests).
#
# Provides:
#   build_bwrap_args()  — populates the bwrap_args array
#
# Callers must set WORKSPACE before sourcing.

# --- Configurable lists (edit here) ---

# Dirs under $HOME to replace with empty tmpfs
HOME_HIDDEN_DIRS=(.ssh)

# Credential files under $HOME to bind to empty file
HOME_CREDENTIAL_FILES=(.npmrc .pypirc .netrc .htpasswd)

# File name patterns for workspace sensitive file scan (find -name args).
# NOTE: .npmrc etc. are only hidden under $HOME (above).
# Workspace copies are project config, not credentials.
SENSITIVE_FILE_PATTERNS=(
    .env '.env.*'
    credentials.json
    secrets.yaml secrets.yml
    token.json
    '*.pem' '*.key' '*.p12' '*.pfx'
    '*.jks' '*.keystore'
)

# Dirs to prune from workspace sensitive file scan
SCAN_PRUNE_DIRS=(.git node_modules .pnpm-store .ralph)

# Files excluded from hiding (exact basename match)
SCAN_EXCLUDE_FILES=(.env.example .env.sample .env.template)

# --- End configurable lists ---

build_bwrap_args() {
    EMPTY_FILE="/tmp/.bwrap-empty"
    [[ -f "$EMPTY_FILE" ]] || touch "$EMPTY_FILE" || {
        echo "ERROR: cannot create $EMPTY_FILE" >&2
        return 1
    }
    truncate -s 0 "$EMPTY_FILE" || {
        echo "ERROR: cannot truncate $EMPTY_FILE" >&2
        return 1
    }

    # NOTE: ~/.claude-sandbox/bin (wrapper directory) is intentionally NOT
    # listed here. It is covered by the base --ro-bind / / layer (read-only).
    # The wrapper runs outside the sandbox; the sandbox only needs the real
    # binary at ~/.local/bin/claude (writable via ~/.local bind below).
    bwrap_args=(
        --ro-bind / /
        --bind "$WORKSPACE" "$WORKSPACE"
        --ro-bind "$WORKSPACE/.devcontainer" "$WORKSPACE/.devcontainer"
        --ro-bind "$WORKSPACE/.claude" "$WORKSPACE/.claude"
        --bind "$WORKSPACE/.claude/rules" "$WORKSPACE/.claude/rules"
        --bind "$WORKSPACE/.claude/skills" "$WORKSPACE/.claude/skills"
        --bind "$WORKSPACE/.claude/agents" "$WORKSPACE/.claude/agents"
        --bind "$WORKSPACE/.claude/plans" "$WORKSPACE/.claude/plans"
        --bind /tmp /tmp
        --ro-bind /home/vscode /home/vscode
        --bind /home/vscode/.claude /home/vscode/.claude
        --bind /home/vscode/.local /home/vscode/.local
        --bind /home/vscode/.cache /home/vscode/.cache
        --bind /home/vscode/.npm /home/vscode/.npm
        --bind /home/vscode/.config/gh /home/vscode/.config/gh
        --bind /home/vscode/.config/fish /home/vscode/.config/fish
        --dev /dev
        --proc /proc
        --die-with-parent
        --unsetenv GH_TOKEN
        --unsetenv GITHUB_TOKEN
    )

    # --- Sensitive file hiding ---

    # Hide directories under $HOME with empty tmpfs
    for d in "${HOME_HIDDEN_DIRS[@]}"; do
        if [[ -d "/home/vscode/$d" ]]; then
            bwrap_args+=(--tmpfs "/home/vscode/$d")
        fi
    done

    # Hide credential files under $HOME with empty file
    for f in "${HOME_CREDENTIAL_FILES[@]}"; do
        if [[ -f "/home/vscode/$f" ]]; then
            bwrap_args+=(--ro-bind "$EMPTY_FILE" "/home/vscode/$f")
        fi
    done

    # Workspace sensitive files (dynamic scan)
    # Build find -name arguments from SENSITIVE_FILE_PATTERNS
    local sensitive_args=()
    for p in "${SENSITIVE_FILE_PATTERNS[@]}"; do
        if [[ ${#sensitive_args[@]} -gt 0 ]]; then
            sensitive_args+=(-o)
        fi
        sensitive_args+=(-name "$p")
    done

    # Build find -path prune arguments from SCAN_PRUNE_DIRS
    local prune_args=()
    for d in "${SCAN_PRUNE_DIRS[@]}"; do
        prune_args+=(-path "*/$d" -prune -o)
    done

    # Build associative lookup for excluded basenames
    local -A _exclude_map=()
    for e in "${SCAN_EXCLUDE_FILES[@]}"; do
        _exclude_map["$e"]=1
    done

    while IFS= read -r -d '' f; do
        # Skip explicitly excluded files
        if [[ -n "${_exclude_map[${f##*/}]+x}" ]]; then
            continue
        fi
        bwrap_args+=(--ro-bind "$EMPTY_FILE" "$f")
    done < <(find "$WORKSPACE" -maxdepth 5 \
        "${prune_args[@]}" \
        \( "${sensitive_args[@]}" \) -print0 2>/dev/null)
}
