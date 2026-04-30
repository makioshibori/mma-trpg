# Blocked Operation Handoff

## When an Operation is Blocked

When a pre-execution or post-execution check exits with a non-zero status, returns a "BLOCKED:" message, or a permission rule rejects the operation:

1. Stop immediately
2. Do not attempt any workaround
3. Hand off the blocked task to the human

## Prohibited Actions After a Block

- Retrying the same operation with variations
- Using a different tool to achieve the same result
- Renaming or relocating files to avoid path-based blocks
- Writing scripts to perform the blocked action indirectly
- Modifying guard scripts, configuration, or pattern files
- Suggesting the human disable or modify guards
- Splitting the operation into smaller steps that individually pass
- Using encoding tricks, heredocs, or redirection to bypass pattern matching

## Rationale

Guards and permissions enforce workflow boundaries. Bypassing them undermines the constraints they protect, wastes tokens on doomed retry loops, and erodes trust.
