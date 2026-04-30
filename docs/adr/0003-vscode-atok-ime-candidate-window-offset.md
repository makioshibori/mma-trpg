# VSCode上でATOK IME候補ウィンドウの位置がずれる問題

<!-- https://github.com/adr/madr/blob/4.0.0/template/adr-template-minimal.md -->

## Context and Problem Statement

VSCode（統合ターミナル＋Claude Code拡張チャットUI）でATOKのIME候補ウィンドウがカーソル位置から約3行下にずれて表示される。日本語入力時のUXを大きく損なうため、VSCode設定での解決を試みた。

## Considered Options

- `terminal.integrated.gpuAcceleration: "off"` — GPU描画を無効化してIME座標計算のずれを解消する
- `terminal.integrated.lineHeight: 1` — 行高さを明示指定してIME座標計算を安定させる
- `window.zoomLevel: 0` — ズームレベルを明示的にリセットして座標計算の倍率ずれを防ぐ

## Decision Outcome

Chosen option: "いずれの設定も採用しない（ロールバック）", because 上記3設定をすべて試行したが、いずれもATOK候補ウィンドウの位置ずれに対して効果がなかった。根本原因はVSCodeが内部で使用するElectron（Chromium）のIME座標計算にあり、VSCodeのユーザー設定レベルでは制御できない。

### 根本原因

VSCodeはElectron上で動作しており、IME候補ウィンドウの位置はChromiumのテキスト入力レイヤーが制御している。統合ターミナル（xterm.js）やWebview上のチャットUIでは、IMEのcomposition eventに対して正確なカーソル座標を返せないケースがあり、これがATOKの候補ウィンドウ位置ずれとして顕在化する。この挙動はVSCode/Electronの既知の制約であり、エディタ設定では解決できない。

### 推奨ワークアラウンド

- エディタ領域で日本語を入力し、ターミナル／チャットUIにペーストする
- ATOK側の設定で候補ウィンドウの表示位置を「カーソル位置に追従」から固定位置に変更する
- 別のIME（Windows標準のMicrosoft IMEなど）で症状が軽減するか確認する

### Consequences

- Good, because 効果のない設定をdevcontainer.jsonから除去でき、設定の意図が明確になる
- Good, because 調査結果が記録され、同じ調査を繰り返すことを防げる
- Bad, because 根本的な解決には至っておらず、ワークアラウンドに頼る必要がある

## Status

Accepted — 解決策なし（Electron/Chromium の制限）。ワークアラウンドのみ記録

## Date

2026-03-13
