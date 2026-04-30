---
name: data-processing
description: Data transformation with miller (mlr) and yq — CSV/TSV/JSON/YAML conversion, aggregation, filtering. Use when processing structured data files. データ処理タスクを依頼されたときに使用する。
---

# Data Processing

miller (`mlr`) と `yq` によるデータ変換パターン。

## When to Activate

- CSV/TSV/JSONファイルの変換・集計・フィルタリングを依頼されたとき
- YAML操作やYAML↔JSON変換が必要なとき
- 構造化データのパイプライン処理が必要なとき

## miller (`mlr`)

tabular/structured データの変換ツール。入出力形式を `--csv`, `--json`, `--tsv`, `--pprint` で指定する。

### 主要 verb

```bash
# 先頭N行
mlr --csv head -n 10 data.csv

# ソート
mlr --csv sort-within-groups -f category -nr amount data.csv

# フィルタ
mlr --csv filter '$amount > 1000' data.csv

# 統計
mlr --csv stats1 -a mean,count,sum -f amount -g category data.csv

# カラム選択
mlr --csv cut -f name,email,role data.csv

# カラム追加・変換
mlr --csv put '$total = $price * $quantity' data.csv

# リシェイプ (wide↔long)
mlr --csv reshape --o-k field --o-v value data.csv

# 結合
mlr --csv join -j id -f lookup.csv data.csv

# 形式変換
mlr --icsv --ojson cat data.csv        # CSV → JSON
mlr --ijson --ocsv cat data.json       # JSON → CSV

# グループ集計
mlr --csv group-by category then stats1 -a sum -f amount data.csv
```

### パイプライン

verb をチェーンできる:

```bash
mlr --csv filter '$status == "active"' then sort-within-groups -f name then cut -f name,email data.csv
```

## yq

YAML/JSON/XML/TOML のクエリ・変換ツール。jq ライクな構文を使う。

### 主要操作

```bash
# 値の取得
yq '.services.app.image' docker-compose.yml

# 値の更新
yq -i '.services.app.image = "node:22"' docker-compose.yml

# 配列操作
yq '.items[] | select(.name == "target")' config.yml
yq '.items += [{"name": "new"}]' config.yml

# ファイルマージ
yq eval-all 'select(fileIndex == 0) * select(fileIndex == 1)' base.yml override.yml

# YAML → JSON
yq -o json config.yml

# JSON → YAML
yq -P config.json

# 複数ドキュメント処理
yq eval 'select(documentIndex == 0)' multi.yml

# キーの列挙
yq 'keys' config.yml

# 条件付き更新
yq '(.services.[] | select(.image == "node:*")).image = "node:22"' compose.yml
```

## 組み合わせ例

```bash
# YAMLから値を抽出してCSV加工
yq -o json '.data[]' input.yml | mlr --json --ocsv cut -f name,value

# CSVを集計してYAMLレポート生成
mlr --csv stats1 -a sum,mean -f amount -g category data.csv | mlr --icsv --ojson cat | yq -P
```
