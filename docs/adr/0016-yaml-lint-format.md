# ADR-0016: YAML Linter / Formatter Selection

## Context

The existing lint/format pipeline covers JSON (Biome), Markdown (markdownlint-cli2),
Shell (shfmt + shellcheck), and TOML (taplo), but YAML—frequently used in
`lefthook.yml`, `compose.yml`, GitHub Actions workflows, and other config files—had
no project-level quality gate. Format drift and syntax errors passed through both
pre-commit hooks and CI unchecked.

Several candidates were evaluated under the constraint that the template repository
should minimise language-runtime dependencies (specifically avoiding pip/Python)
while remaining language-agnostic for downstream project repositories.

## Decision

### Formatter / Linter: google/yamlfmt (binary download)

yamlfmt is installed as a statically linked Go binary in the Dockerfile, following
the same pattern already used for shfmt. It supports both formatting and lint-check
mode (`-lint`), requires zero runtime dependencies, and is configured via a
`.yamlfmt` file at the repository root.

The binary is pinned by version via a Dockerfile `ARG` and downloaded from GitHub
Releases at image build time, ensuring deterministic builds and layer caching.

### VSCode integration

- **`redhat.vscode-yaml`**: Provides schema validation, completion, and hover for
  YAML files (Kubernetes, GitHub Actions, Docker Compose schemas auto-detected via
  JSON Schema Store). Its built-in Prettier-based formatter is **disabled**
  (`yaml.format.enable: false`) to avoid conflict with yamlfmt.
- **`bluebrown.yamlfmt`** (optional): A thin wrapper that invokes the local yamlfmt
  binary via stdin, enabling format-on-save in VSCode using the same binary and
  `.yamlfmt` config as the CLI pipeline. The extension is ~5 KB with zero runtime
  dependencies; source should be reviewed before adoption (see Security Notes below).

### Pipeline integration

- **lefthook (pre-commit)**: `yamlfmt -lint` or `yamlfmt` with `stage_fixed`,
  matching the existing pattern for shfmt and Biome.
- **CI (GitHub Actions)**: `yamlfmt -lint -quiet` step added to the quality gate job.
  The binary is already present in the Dev Container image; CI installs it via the
  same curl + tar pattern.

## Consequences

### Positive

- YAML format drift and syntax errors are caught at commit time and in CI.
- Single binary, no new language runtime added to the template.
- CLI and editor use the same binary and config (`.yamlfmt`), eliminating
  format-on-save vs. pre-commit discrepancies.
- Installation pattern is identical to shfmt—no new concepts for contributors.

### Negative

- yamlfmt is maintained primarily by a single contributor (@braydonk) in spare time
  and is not officially supported by Google. Bus-factor risk exists, though the Go
  binary can be forked if necessary.
- No native VSCode extension from the yamlfmt project; the third-party wrapper
  (`bluebrown.yamlfmt`) is low-adoption (7 stars as of 2026-03).

### Security Notes

- `bluebrown.yamlfmt` vsix is ~5.5 KB with zero `dependencies` (devDependencies
  only). It shells out to the local yamlfmt binary via stdin (`-in` flag). The
  attack surface is minimal, but the vsix should be diffed against the GitHub source
  on each update, as the Marketplace does not guarantee source-binary equivalence.
- `redhat.vscode-yaml` collects anonymous telemetry by default; disable with
  `redhat.telemetry.enabled: false`.

## Alternatives Considered

| Tool | Verdict | Reason |
|---|---|---|
| **yamllint** (Python) | Rejected | pip dependency violates template constraint; lint-only, no autofix |
| **Prettier** (Node) | Rejected | Already using Biome for JSON/JS/TS scope; adding Prettier creates tool overlap and dual-ignore-file management (`.prettierignore`). vscode-yaml internally bundles its own Prettier version, risking format divergence between editor and CLI |
| **yamlfix** (Python) | Rejected | Same pip dependency issue as yamllint |
| **yaml-lint** (npm) | Rejected | Lint-only, no format; unmaintained (4 years) |
| **Biome** (YAML support) | Deferred | YAML parser is in progress; 2026 roadmap lists "Stabilize YAML". When shipped, consolidation into Biome should be re-evaluated to eliminate yamlfmt |
| **Prettier replacing Biome for JSON+YAML** | Rejected | Biome already covers JSON/JS/TS with superior lint rules and performance. Replacing Biome with Prettier at template level downgrades capability; re-introducing Biome at project level wastes migration effort |

## Open Questions

- When Biome stabilises YAML support, the yamlfmt dependency should be removed and
  this ADR superseded. Track: <https://github.com/biomejs/biome/issues/2365>
- The decision to keep Biome at the template level (despite its primary value being
  for JS/TS projects added downstream) was explicitly deferred. If the template's
  language-agnostic posture is tightened in the future, Biome itself may be moved to
  a project-level concern, which would reopen the YAML tooling question.

## Status

Superseded by ADR-0017

## Date

2026-03-18
