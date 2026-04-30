# Security Overview

Updated: 2026-03-26

Security model for AI coding agents in this devcontainer. Three security layers plus quality tooling.

```text
Security:
  Layer 1: bwrap (filesystem)    — mount namespace isolation, credential hiding
  Layer 2: nftables (network)    — outbound port/DNS filtering
  Layer 3: permissions.deny      — supplementary tool-level deny patterns

Quality:
  hooks                          — linter config protection, auto-format
```

## Layer 1: bubblewrap (Filesystem Isolation)

Wraps the entire Claude Code process in a user namespace with restricted mounts.

- `/` read-only, `/workspace` read-write, `/tmp` and cache dirs read-write
- `.claude/` settings and hooks are read-only (prevents agent self-modification)
- Sensitive files (credentials, secrets) are hidden at startup by binding to empty files or tmpfs. See `bwrap-common.sh` for the actual patterns.

Note: A wrapper script at `~/.claude-sandbox/bin/claude` takes PATH precedence over the real binary at `~/.local/bin/claude`. Claude auto-updates overwrite `~/.local/bin/claude` (the intended exec target), leaving the wrapper unaffected.

Implementation: `.devcontainer/sandbox/bwrap-common.sh`, `claude-wrapper.sh`

## Layer 2: nftables (Network Isolation)

- Default policy: DROP on input/output/forward
- Allowed outbound: established connections, loopback, host network (auto-detected CIDR), ports 80/443/22 only
- DNS restricted to Cloudflare for Families (1.1.1.2, 1.0.0.2)

Implementation: `.devcontainer/firewall.nft`, `init-firewall.sh`

## Layer 3: permissions.deny (Supplementary)

A supplementary safety net to catch obviously dangerous operations (`rm -rf`, `git push --force`, `eval`, etc.). Pattern matching expressiveness is limited and Claude Code can find workarounds, so this layer should not be relied upon as a primary defense.

Implementation: `.claude/settings.json`

## Hooks (Quality Tooling)

Hooks serve quality assurance only, not security (see ADR-0043).

- `pre-linter-guard.ts` (PreToolUse) — blocks modification of linter configs
- `post-tool-lint.ts` (PostToolUse) — auto-format and lint after edits (fail-open)

## Container Security Settings

`compose.yml` requires:

- `seccomp: unconfined` — required for bwrap `unshare(CLONE_NEWUSER)`
- `cap_add: NET_ADMIN, NET_RAW` — required for nftables rules
- `dns: 1.1.1.2, 1.0.0.2` — Cloudflare for Families

## Known Constraints

- TOCTOU: `.env` files created after bwrap startup are not hidden (ADR-0055)
- maxdepth 5: secrets deeper than 5 levels are not scanned (ADR-0055)
- `/proc/self/environ`: not isolatable via mount namespace; GH_TOKEN removed from env via `gh auth login` + `--unsetenv` (ADR-0060), permissions.deny retained for other env vars

## Related ADRs

- ADR-0043: bwrap + nftables adoption (supersedes 0001, 0034, 0036, 0040, 0041)
- ADR-0055: Process-wide bwrap wrapper, permissions.deny reduction
- ADR-0062: PATH-based wrapper (supersedes ADR-0055 rename strategy)
- ADR-0063: Wrapper symlink, .devcontainer read-only protection
- ADR-0005: DNS filtering with Cloudflare for Families
- ADR-0004: GH_TOKEN secure injection (superseded by ADR-0060)
- ADR-0060: GH_TOKEN env var removal, gh auth login + --unsetenv
