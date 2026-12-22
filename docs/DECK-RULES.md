# deck-rules.json の書き方

[取得元設定の作り方](AUTHORING.md)の続きで、デッキの統計・構築の決まり・テキストの読み書き・印刷を決める `deck-rules.json` の書き方です。

## 1. 全体

| 項目 | 必須 | 内容 | 書かないとき |
| --- | --- | --- | --- |
| `attributes` | ○ | 詳細の項目から作る、デッキで数える属性 | `{}` でよい |
| `stats` | | 統計のグラフ | グラフが出ない |
| `formats` | | 構築の決まり | 枚数などを検査しない |
| `textIO` | | デッキのテキストの書き出しと読み込み | テキストの入出力が使えない |
| `proxyPdf` | | 印刷用 PDF のカードの大きさ | PDF を出力できない |

ファイルそのものは省略できません。何も決めないときは、次の内容にします。

```json
{ "attributes": {}, "stats": [] }
```

先に `attributes` を書き、`stats` と `formats` からその名前を指します。例は、`sources/example-html/` の `deck-rules.json` にもあります。

## 2. 属性（attributes）

```json
"attributes": {
  "cardName": { "field": "name", "type": "text", "source": "detail", "sides": "first" },
  "cardType": { "field": "cardType", "type": "list", "separator": "・", "sides": "all" },
  "cost": { "field": "cost", "type": "number", "sides": "first" }
}
```

キーは属性の名前で、自由に付けられます。`field` は `scraping.json` の詳細の項目（HTML 方式は `detail.parser.fields`、JSON 方式は `api.detailFields`）です。検索結果だけにある項目は使えません。

| `type` | 使いどころ | `sides` に書けるもの |
| --- | --- | --- |
| `text` | 名前や使用可否など、1 つの文字 | `first`・`all` |
| `number` | コストなどの数 | `first`・`all`・`min`・`max`・`each` |
| `list` | 種類や色など、1 枚が複数持つもの | `first`・`all` |

`sides` は、面が 2 つ以上あるカードで使う値です。

| 値 | 使う値 |
| --- | --- |
| `first` | 最初の面 |
| `all` | すべての面。同じ値は 1 つにまとめる |
| `min`・`max` | すべての面のうち、一番小さい・大きい数 |
| `each` | 面ごとに数える。6 と 6 の面なら、6 を 2 回数える |

`text` に書けるもの:

- `join`: 面ごとの文字をつなぐ区切り。省略すると ` // ` です。
- `source`: `"detail"` にすると、面ではなくカード全体の値を使います。使えるのは `name`（カード全体の名前）です。面ごとの名前が区切りでつながっているカードでは、`join` に同じ区切りを書いてください。

`list` に書けるもの（上から順に処理します）:

| 項目 | 内容 |
| --- | --- |
| `before` | この文字より前だけを使う |
| `separator` | この文字で分ける。省略すると分けない |
| `pattern` | 分けた文字から、正規表現に一致した部分をすべて取り出す。括弧があれば 1 番目の括弧の中身 |
| `emptyValue` | 取得元の値が空の配列か空の文字だったときの値（例: `無色`）。項目そのものが無いときは使わない |
| `labels` | 値 → 画面に出す名前。条件に書く値も、置き換えた後の名前になる |

取得元の値が配列なら、`separator` を書かなくても 1 つずつ数えます。

## 3. 統計（stats）

```json
"stats": [
  { "id": "cost", "label": "コスト", "attribute": "cost", "chart": "histogram", "max": 7 },
  { "id": "cardType", "label": "種類", "attribute": "cardType", "chart": "bars",
    "order": ["生き物", "道具"], "swatches": { "生き物": "#69a676", "道具": "#a6a6a6" } }
]
```

| 項目 | 内容 |
| --- | --- |
| `id` | 統計ごとに違う名前 |
| `label` | 画面に出す名前 |
| `attribute` | 属性の名前 |
| `chart` | `histogram`（数の分布。`number` の属性だけ）か `bars`（値ごとの枚数） |
| `max` | `histogram` の上端（1〜100。省略すると 10）。これ以上は「10+」のようにまとめる |
| `order` | `bars` の並び順。書いていない値は後ろに、枚数の多い順で並ぶ |
| `swatches` | 値 → 色（`#rrggbb`） |

値の無いカードは「なし」に数えます。1 枚が複数の値を持つと、それぞれに数えます。詳細をまだ取得していないカードは数えません。

## 4. 構築の決まり（formats）

```json
"formats": [
  {
    "id": "standard",
    "name": "通常",
    "copyLimit": {
      "groupBy": "cardName",
      "default": 3,
      "exceptions": [
        { "when": { "attribute": "cardName", "operator": "equals", "value": "星のかけら" }, "limit": null }
      ]
    },
    "subDecks": [
      { "role": "main", "name": "メインデッキ", "size": { "min": 40, "max": 60 } },
      { "role": "extra", "name": "エクストラデッキ", "size": { "max": 15 }, "optional": true,
        "accepts": { "attribute": "cardType", "operator": "equals", "value": "エクストラ" } }
    ]
  }
]
```

この例は「メインデッキは 40〜60 枚、同じ名前は 3 枚まで（星のかけらは何枚でも）、エクストラのカードは別に 15 枚まで」です。

- フォーマットは複数書けます。先頭が既定になります。
- **公開した後は `id` を変えないでください。** デッキとワークスペースが覚えています。消したり変えたりすると、そのフォーマットのデッキは検査できなくなり、利用者は選び直す必要があります。
- 決まりに合わないカードも、デッキには入れられます。アプリは問題として知らせるだけです。

### 4.1 条件

`exceptions` の `when` や `accepts` には、属性の条件を書きます。

```json
{ "attribute": "cardType", "operator": "equals", "value": "エクストラ" }
```

| `operator` | 当てはまるとき |
| --- | --- |
| `equals` | 値と同じ |
| `includes` | 値を含む |
| `matches` | 正規表現に一致する（6 章の制限あり） |

`list` の属性は、どれか 1 つの値が当てはまれば当てはまります。数の属性も、`value` は文字（`"3"`）で書きます。

### 4.2 同じカードの上限（copyLimit）

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `groupBy` | ○ | 同じカードとして数える属性（`text`）。別の版も同じ名前なら合わせて数える |
| `default` | ○ | 上限の枚数。`null` は無制限 |
| `exceptions` | | 条件（`when`）に当てはまるカードの上限（`limit`）。複数に当てはまれば、先に書いたものを使う |

すべてのデッキ区分の枚数を合わせて数えます。

### 4.3 デッキ区分（subDecks）

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `role` | ○ | 区分の役割の名前。メインデッキは `main` にする |
| `name` | ○ | 画面に出す名前 |
| `size` | ○ | 枚数の `min` と `max`。どちらも省略でき、`{}` は制限なし |
| `optional` | | `true` なら、0 枚のときは枚数を検査しない |
| `accepts` | | この区分に入れるカードの条件 |
| `includeRoles` | | 枚数に加えるほかの役割（例: メインの枚数にリーダーを含める） |
| `sizeAdjustments` | | 条件に当てはまるカード 1 枚ごとに、`min` と `max` を `add` だけ増減する |

- `accepts` を書くと、メインデッキへ足したカードのうち当てはまるものが、その区分へ自動で入ります。複数に当てはまれば、先に書いた区分を使います。
- `accepts` に当てはまるカードが別の区分にあると、置き場所の問題として知らせます。

```json
"sizeAdjustments": [
  { "when": { "attribute": "cardName", "operator": "equals", "value": "大きな書庫" }, "add": 20 }
]
```

### 4.4 使用可否（legality）

取得元が、カードごとに使えるかどうかを返すときに使います。

```json
"legality": {
  "attribute": "standardLegality",
  "values": {
    "legal": { "label": "使用可", "allowed": true },
    "restricted": { "label": "制限", "allowed": true, "limit": 1 },
    "banned": { "label": "禁止", "allowed": false }
  }
}
```

- `attribute` は `text` の属性です。`values` のキーは、取得元が返す値です。
- `limit` は、その値のカードの上限です。`copyLimit` より優先します。
- `values` に無い値のカードは、「必要な情報がない」と知らせます。

### 4.5 そのほかの決まり

- `attributeSubsets`: すべてのカードの属性の値が、ある役割のカードの値に含まれること（例: デッキの色はリーダーの色だけ）。`attribute` は `list` の属性です。
- `exclusiveSets`: いくつかの組のうち、合わせて `max` 組までしか入れられないこと。

```json
"attributeSubsets": [{ "attribute": "color", "role": "leader", "label": "リーダーの色" }],
"exclusiveSets": [
  {
    "label": "開始時に置くカード",
    "max": 1,
    "sets": [
      { "name": "朝の塔", "when": { "attribute": "cardName", "operator": "equals", "value": "朝の塔" } },
      { "name": "夜の塔", "when": { "attribute": "cardName", "operator": "equals", "value": "夜の塔" } }
    ]
  }
]
```

## 5. テキストと印刷

### 5.1 テキストの入出力（textIO）

```json
"textIO": {
  "output": "count-space-name",
  "input": ["count-space-name", "count-times-name", "name"],
  "heading": { "prefix": "【", "suffix": "】" }
}
```

| 値 | 行の形 |
| --- | --- |
| `count-space-name` | `3 赤い竜` |
| `count-times-name` | `3 x 赤い竜` |
| `name-times-count` | `赤い竜 x 3` |
| `name` | `赤い竜`（1 枚。`input` だけ） |

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `output` | ○ | 書き出す形 |
| `input` | ○ | 読み込める形。`output` の形も必ず含める |
| `heading` | ○ | デッキ区分の見出しの前後の文字。空白は使えない |
| `sectionAliases` | | 見出しの行の文字 → 区分。ほかのツールの書き方を読むときに使う（例: `{ "Sideboard": { "name": "サイドボード", "role": "side" } }`） |
| `stripSetCollector` | | `true` なら、`3 名前 (ABC) 123` の行から後ろの版の記号を取り除く |

**読み込みには、`scraping.json` の `nameLookup`（[作り方](AUTHORING.md)の 5.3 節）も必要です。** 無いと、名前からカードを探せません。

### 5.2 印刷用 PDF（proxyPdf）

```json
"proxyPdf": { "widthMm": 63, "heightMm": 88 }
```

カードの大きさを mm で書きます。A4 の余白の内側（幅 189.68、高さ 276.68）までです。印刷には、検索結果の `thumbnailUrl` の画像を使います。小さい画像を指していると、印刷もぼやけます。

## 6. 正規表現の制限

`pattern` と、`matches` の `value` には、`scraping.json` の正規表現の制限（[作り方](AUTHORING.md)の 9 章）に加えて、次の制限があります。

- 長さが決まらない繰り返し（`*`・`+`・`{2,}` など）は 1 つまで。
- 選択肢（`|`）と省ける部分（`?`）の組み合わせは、合わせて 64 通りまで。

長い正規表現になるときは、`list` の `separator` で分けてから `equals` で比べると簡単になります。
