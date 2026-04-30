# Devcontainer CLI Tools

CLI tools available in the devcontainer environment.

## Package Aliases

Some Ubuntu packages install under different command names:

| Package          | Command |
| ---------------- | ------- |
| bat (batcat)     | `bat`   |
| fd-find (fdfind) | `fd`    |

## CLI Tool Reference

Use these tools for tasks that built-in agent tools cannot handle:

| Tool               | Use Case                                         |
| ------------------ | ------------------------------------------------ |
| `delta`            | Readable diff output                             |
| `duf`              | Disk usage overview                              |
| `eza --tree`       | Directory tree visualization                     |
| `mlr`              | CSV/TSV/JSON data transformation and aggregation |
| `yq`               | YAML manipulation and YAML-JSON conversion       |
| `dig` / `nslookup` | DNS investigation                                |
| `nft`              | Firewall inspection and configuration            |
