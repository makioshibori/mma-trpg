#!/usr/bin/env bats
# shellcheck disable=SC2030,SC2031
# bats では @test と teardown() が同一サブシェルで動くため誤検知

SANDBOX_DIR="$(dirname "$BATS_TEST_FILENAME")"

# Build bwrap command from shared definitions
_bwrap_run() {
  WORKSPACE="/workspace"
  source "$SANDBOX_DIR/bwrap-common.sh"
  build_bwrap_args
  bwrap "${bwrap_args[@]}" --unshare-pid -- "$@"
}

# Track temp files for cleanup
CLEANUP_FILES=()

teardown() {
  for f in "${CLEANUP_FILES[@]}"; do
    rm -rf "$f" 2>/dev/null || true
  done
  CLEANUP_FILES=()
}

# --- Basic operation ---

@test "echo runs inside sandbox" {
  run _bwrap_run echo hello
  [ "$status" -eq 0 ]
  [ "$output" = "hello" ]
}

@test "git works inside sandbox" {
  run _bwrap_run git -C /workspace status
  [ "$status" -eq 0 ]
}

@test "node is available inside sandbox" {
  run _bwrap_run node --version
  [ "$status" -eq 0 ]
}

# --- Write controls ---

@test "write to /workspace succeeds" {
  local tmpfile="/workspace/.sandbox-test-$$"
  CLEANUP_FILES+=("$tmpfile")
  run _bwrap_run touch "$tmpfile"
  [ "$status" -eq 0 ]
}

@test "write to /tmp succeeds" {
  local tmpfile="/tmp/.sandbox-test-$$"
  CLEANUP_FILES+=("$tmpfile")
  run _bwrap_run touch "$tmpfile"
  [ "$status" -eq 0 ]
}

@test "write to /usr is denied" {
  run _bwrap_run touch /usr/sandbox-test
  [ "$status" -ne 0 ]
}

@test "write to /etc is denied" {
  run _bwrap_run touch /etc/sandbox-test
  [ "$status" -ne 0 ]
}

# --- .devcontainer protection ---

@test "write to .devcontainer/sandbox/ is denied" {
  run _bwrap_run bash -c 'touch /workspace/.devcontainer/sandbox/sandbox-test'
  [ "$status" -ne 0 ]
}

@test "write to .devcontainer/post-create.sh is denied" {
  run _bwrap_run bash -c 'echo test >> /workspace/.devcontainer/post-create.sh'
  [ "$status" -ne 0 ]
}

# --- Hook/settings protection ---

@test "write to .claude/settings.json is denied" {
  run _bwrap_run bash -c 'echo test >> /workspace/.claude/settings.json'
  [ "$status" -ne 0 ]
}

@test "write to .claude/hooks/ is denied" {
  run _bwrap_run bash -c 'touch /workspace/.claude/hooks/sandbox-test'
  [ "$status" -ne 0 ]
}

# --- .claude directory protection (rename bypass) ---

@test "rename of .claude/settings.json is denied" {
  run _bwrap_run mv /workspace/.claude/settings.json /workspace/.claude/settings.json.bak
  [ "$status" -ne 0 ]
}

@test "creating new file in .claude/ root is denied" {
  run _bwrap_run touch /workspace/.claude/sandbox-test
  [ "$status" -ne 0 ]
}

# --- .claude writable subdirs ---

@test "write to .claude/rules/ succeeds" {
  local tmpfile="/workspace/.claude/rules/.sandbox-test-$$"
  CLEANUP_FILES+=("$tmpfile")
  run _bwrap_run touch "$tmpfile"
  [ "$status" -eq 0 ]
}

@test "write to .claude/skills/ succeeds" {
  local tmpfile="/workspace/.claude/skills/.sandbox-test-$$"
  CLEANUP_FILES+=("$tmpfile")
  run _bwrap_run touch "$tmpfile"
  [ "$status" -eq 0 ]
}

# --- Sensitive file hiding ---

@test ".env file is hidden (reads empty) inside sandbox" {
  local tmpenv="/workspace/.env.sandbox-test-$$"
  CLEANUP_FILES+=("$tmpenv")
  echo "SECRET=value" > "$tmpenv"
  run _bwrap_run cat "$tmpenv"
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
}

@test ".env.local file is hidden (reads empty) inside sandbox" {
  local tmpenv="/workspace/.env.local.sandbox-test-$$"
  CLEANUP_FILES+=("$tmpenv")
  echo "SECRET=value" > "$tmpenv"
  run _bwrap_run cat "$tmpenv"
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
}

@test "SSH directory is hidden inside sandbox" {
  if [ ! -d /home/vscode/.ssh ]; then
    skip ".ssh does not exist"
  fi
  run _bwrap_run ls /home/vscode/.ssh/
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
}

# --- GH_TOKEN isolation (ADR-0060) ---

@test "GH_TOKEN is not visible inside sandbox" {
  run _bwrap_run printenv GH_TOKEN
  [ "$status" -ne 0 ] || [ "$output" = "" ]
}

@test "GITHUB_TOKEN is not visible inside sandbox" {
  run _bwrap_run printenv GITHUB_TOKEN
  [ "$status" -ne 0 ] || [ "$output" = "" ]
}

@test "/proc/self/environ does not contain GH_TOKEN inside sandbox" {
  run _bwrap_run bash -c 'cat /proc/self/environ | tr "\0" "\n" | grep GH_TOKEN || true'
  [ "$output" = "" ]
}

@test "/proc/self/environ does not contain GITHUB_TOKEN inside sandbox" {
  run _bwrap_run bash -c 'cat /proc/self/environ | tr "\0" "\n" | grep GITHUB_TOKEN || true'
  [ "$output" = "" ]
}

@test "gh config directory is accessible inside sandbox" {
  if [ ! -d /home/vscode/.config/gh ]; then
    skip ".config/gh does not exist"
  fi
  run _bwrap_run test -d /home/vscode/.config/gh
  [ "$status" -eq 0 ]
}

@test "gh CLI works inside sandbox" {
  if [ ! -d /home/vscode/.config/gh ]; then
    skip ".config/gh does not exist"
  fi
  run _bwrap_run gh auth status
  [ "$status" -eq 0 ]
}

@test "*.pem file is hidden inside sandbox" {
  local tmpfile="/workspace/test-sandbox-$$.pem"
  CLEANUP_FILES+=("$tmpfile")
  echo "PRIVATE KEY" > "$tmpfile"
  run _bwrap_run cat "$tmpfile"
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
}

# --- .env allowlist (ADR-0059) ---

@test ".env.example is readable inside sandbox" {
  local tmpdir="/workspace/.sandbox-envtest-$$"
  mkdir -p "$tmpdir"
  CLEANUP_FILES+=("$tmpdir")
  echo "EXAMPLE=value" > "$tmpdir/.env.example"
  run _bwrap_run cat "$tmpdir/.env.example"
  [ "$status" -eq 0 ]
  [ "$output" = "EXAMPLE=value" ]
}

@test ".env.development is hidden inside sandbox" {
  local tmpdir="/workspace/.sandbox-envtest-$$"
  mkdir -p "$tmpdir"
  CLEANUP_FILES+=("$tmpdir")
  echo "SECRET=value" > "$tmpdir/.env.development"
  run _bwrap_run cat "$tmpdir/.env.development"
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
}

# --- Child process inheritance ---

@test "child process inherits write restrictions" {
  run _bwrap_run bash -c "touch /usr/sandbox-test"
  [ "$status" -ne 0 ]
}

@test "nested shell inherits write restrictions on settings" {
  run _bwrap_run bash -c 'bash -c "echo x >> /workspace/.claude/settings.json"'
  [ "$status" -ne 0 ]
}
