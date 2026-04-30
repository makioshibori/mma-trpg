if status is-interactive
    # Commands to run in interactive sessions can go here
    abbr -a rm "rm -i"
    abbr -a ls "eza --icons"
    abbr -a ll "eza -la --icons --git"
    abbr -a lt "eza -T --level 3 --icons"
    abbr -a find fdfind
    abbr -a grep rg
    abbr -a du dust
    abbr -a df duf
    # pnpm tools
    abbr -a biome 'pnpm exec biome'
    abbr -a lefthook 'pnpm exec lefthook'
    abbr -a markdownlint 'pnpm exec markdownlint-cli2'
    abbr -a prettier 'pnpm exec prettier'
    abbr -a tsx 'pnpm exec tsx'
    abbr -a taplo 'pnpm exec taplo'
    abbr -a vitest 'pnpm exec vitest'
    # ralph
    abbr -a ralph 'pnpm exec ralph'
    abbr -a rr 'pnpm exec ralph -H builtin:code-assist run'
    abbr -a rl 'pnpm exec ralph loops list'
    abbr -a ra 'pnpm exec ralph loops attach'
    abbr -a rw 'pnpm exec ralph web --no-open'
    abbr -a rt 'pnpm exec ralph tui'
    # zellij
    abbr -a zj 'zellij --layout claude-multi'
    abbr -a za 'zellij attach'
    abbr -a zl 'zellij list-sessions'
end

starship init fish | source
zoxide init fish | source
