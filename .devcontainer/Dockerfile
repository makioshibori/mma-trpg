FROM mcr.microsoft.com/devcontainers/base:ubuntu24.04

# System / Network / Sandbox
RUN apt-get update && apt-get install -y --no-install-recommends \
    bubblewrap \
    dnsutils \
    nftables \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Editors / Terminal / Basic tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    bat \
    btop \
    delta \
    duf \
    eza \
    fd-find \
    fish \
    fzf \
    miller \
    ripgrep \
    vim \
    zoxide \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Development / External
RUN apt-get update && apt-get install -y --no-install-recommends \
    bats \
    gh \
    shellcheck \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# shfmt (binary download)
ARG SHFMT_VERSION=3.11.0
ARG SHFMT_SHA256=1904ec6bac715c1d05cd7f6612eec8f67a625c3749cb327e5bfb4127d09035ff
RUN curl -fsSL "https://github.com/mvdan/sh/releases/download/v${SHFMT_VERSION}/shfmt_v${SHFMT_VERSION}_linux_amd64" \
    -o /usr/local/bin/shfmt \
    && echo "${SHFMT_SHA256}  /usr/local/bin/shfmt" | sha256sum -c - \
    && chmod +x /usr/local/bin/shfmt

# yq (binary download — mikefarah/yq, not the apt kislyuk/yq wrapper)
ARG YQ_VERSION=4.52.4
ARG YQ_SHA256=0c4d965ea944b64b8fddaf7f27779ee3034e5693263786506ccd1c120f184e8c
RUN curl -fsSL "https://github.com/mikefarah/yq/releases/download/v${YQ_VERSION}/yq_linux_amd64" \
    -o /usr/local/bin/yq \
    && echo "${YQ_SHA256}  /usr/local/bin/yq" | sha256sum -c - \
    && chmod +x /usr/local/bin/yq

# dust (binary download)
ARG DUST_VERSION=1.2.4
ARG DUST_SHA256=4e313f9f854017e58a2ada4c0d1774677b8cf53d63ab55a991d5871d5f504452
RUN curl -fsSL "https://github.com/bootandy/dust/releases/download/v${DUST_VERSION}/dust-v${DUST_VERSION}-x86_64-unknown-linux-musl.tar.gz" \
    -o /tmp/dust.tar.gz \
    && echo "${DUST_SHA256}  /tmp/dust.tar.gz" | sha256sum -c - \
    && tar xz -C /usr/local/bin -f /tmp/dust.tar.gz --strip-components=1 --wildcards '*/dust' \
    && rm /tmp/dust.tar.gz

# Zellij (binary download)
ARG ZELLIJ_VERSION=0.43.1
ARG ZELLIJ_SHA256=541d98efef5558293ef85ad9acd29e4d920b6e881513b9e77255d8207020d75a
RUN curl -fsSL "https://github.com/zellij-org/zellij/releases/download/v${ZELLIJ_VERSION}/zellij-x86_64-unknown-linux-musl.tar.gz" \
    -o /tmp/zellij.tar.gz \
    && echo "${ZELLIJ_SHA256}  /tmp/zellij.tar.gz" | sha256sum -c - \
    && tar xz -C /usr/local/bin -f /tmp/zellij.tar.gz \
    && rm /tmp/zellij.tar.gz

# Starship prompt
RUN curl -sS https://starship.rs/install.sh | sh -s -- --bin-dir /usr/local/bin -y >/dev/null

# User setup - pre-create persistent mount points
RUN mkdir -p /home/vscode/.claude \
    /home/vscode/.codex \
    /home/vscode/.ralph \
    /home/vscode/.local/share/fish \
    && chown -R vscode:vscode \
    /home/vscode/.claude \
    /home/vscode/.codex \
    /home/vscode/.ralph \
    /home/vscode/.local
