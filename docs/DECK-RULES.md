# deck-rules.json の書き方

[プラグインの作り方](AUTHORING.md)の続きで、デッキの統計・構築ルール・テキストの読み書き・印刷を決める `deck-rules.json` の書き方です。

## 1. 全体

| 項目 | 必須 | 内容 | 書かないとき |
| --- | --- | --- | --- |
| `attributes` | ○ | 詳細の項目から作る、デッキで数える属性 | `{}` でよい |
| `stats` | | 統計のグラフ | グラフが出ない |
| `sorts` | | デッキ内の並べ替えの項目（形式 6） | 並べ替えの操作が出ない |
| `formats` | | 構築ルール | 枚数などを検査しない |
| `textIO` | | デッキのテキストの書き出しと読み込み | テキストの入出力が使えない |
| `fills` | | 足りない枚数を埋めるカード（形式 8。5.3 節） | 埋める操作が出ない |
| `proxyPdf` | | 印刷用 PDF のカードの大きさ | PDF を出力できない |

ファイルそのものは省略できません。何も決めないときは、次の内容にします。

```json
{ "attributes": {}, "stats": [] }
```

先に `attributes` を書き、`stats`・`sorts`・`formats`・`textIO.exports`・`fills` からその名前を指します。例は、`sources/example-html/` の `deck-rules.json` にもあります。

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
- `before`（形式 8）: この文字より前だけを使います。`"before": " // "` なら、`表の名前 // 裏の名前` から表の名前だけを取り出します。ほかのサイトに合わせた書き出し（5.1 節）で使います。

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

### 3.1 並べ替え（sorts）

デッキの上の「並べ替え」と、区分の「…」に出す項目です。形式 6 の書き方なので、使うときは `metadata.json` の `configSchemaVersion` を `6` にします（UniDekK 0.7.6 から）。

```json
"sorts": [
  { "id": "cost", "label": "コスト", "by": [{ "attribute": "cost" }, { "attribute": "cardName" }] },
  { "id": "cardType", "label": "種類", "by": [
    { "attribute": "cardType", "order": ["生き物", "道具"] },
    { "attribute": "cost", "direction": "desc" }
  ] }
]
```

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `id` | ○ | 重複しない名前 |
| `label` | ○ | メニューに出す名前 |
| `by` | ○ | 比べる順。前が同じなら次を見る。1 つ以上 |
| `by` の `attribute` | ○ | `attributes` の名前 |
| `by` の `order` | | 値の並び。`text` と `list` だけ。`labels` で置き換えた後の名前で書く。書いていない値は後ろになる |
| `by` の `direction` | | `asc`（小さい順。省略時）か `desc`（大きい順） |

- 1 枚が複数の値を持つときは、`direction` に関わらず、`number` は一番小さい数、`text` と `list` は並びの一番前の値で比べます。`list` でその値も同じなら、値の少ないカードが前です。
- 値の無いカードと、詳細をまだ取得していないカードは、`desc` でも後ろになります。
- すべて同じカードどうしは、今の順のままです。
- メニューには、書いた項目ごとに「（逆順）」も出ます。逆になるのは `by` の最初の属性だけで、値の無いカードは逆順でも後ろです。逆順のための項目を書く必要はありません。

## 4. 構築ルール（formats）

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
| `role` | ○ | 区分の役割の名前。同じフォーマットの中で重ならない。中心になる区分は `main` にする |
| `name` | ○ | 画面に出す名前 |
| `size` | ○ | 枚数の `min` と `max`。どちらも省略でき、`{}` は制限なし |
| `optional` | | `true` なら、0 枚のときは枚数を検査しない |
| `create` | | `true` なら、新しいデッキに自動で作る（形式 5） |
| `defaultTarget` | | `true` なら、追加先を選ばないカードの入る区分。1 つのフォーマットに 1 つまで（形式 5） |
| `accepts` | | この区分に入れるカードの条件 |
| `includeRoles` | | `size` を、ほかの役割と合わせた合計の枚数にする（例: リーダーと合わせて 100 枚）。画面には、合計からほかの役割の枚数を引いた残りを出す（リーダーが 1 枚なら `99`。UniDekK 0.5.4 までは合計のまま） |
| `sizeAdjustments` | | 条件に当てはまるカード 1 枚ごとに、`min` と `max` を `add` だけ増減する |

- 新しいデッキに作る区分は、`create` か `defaultTarget` を書いた区分です。画面には `subDecks` に書いた順で並びます。どちらも書かなければ、`size` に 1 以上の `min` があり、`optional` でない区分を作ります。
- 1 つの区分にでも `create` か `defaultTarget` を書くと、そのフォーマットでは、どちらも書いていない区分を自動で作りません。`min` のあるメインデッキも同じです。自動で作りたい区分のすべてに、どちらかを書いてください。
- 追加先を選ばないカードは、`defaultTarget` の区分に入ります。書かなければ `main`、`main` も無ければ最初に作る区分です。統計と表紙も、この区分を最初に使います。
- `create` と `defaultTarget` を使うときは、`metadata.json` の `configSchemaVersion` を `5` にします（UniDekK 0.6.0 から）。
- `accepts` を書くと、追加先を選ばずに足したカードのうち当てはまるものが、その区分へ自動で入ります。複数に当てはまれば、先に書いた区分を使います。
- `accepts` に当てはまるカードが別の区分にあると、置き場所の問題として知らせます。

リーダーを上に、メインデッキを下に作り、足したカードをメインデッキに入れる例:

```json
"subDecks": [
  { "role": "leader", "name": "リーダー", "size": { "min": 1, "max": 1 }, "create": true },
  { "role": "main", "name": "メインデッキ", "size": { "min": 50, "max": 50 }, "defaultTarget": true },
  { "role": "side", "name": "サイドデッキ", "size": { "max": 10 } }
]
```

サイドデッキは自動では作らず、利用者が必要なときに足します。

条件で枚数を変える例:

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
| `exports` | | 書き出しの種類（形式 8。下） |

**読み込みには、`scraping.json` の `nameLookup`（[作り方](AUTHORING.md)の 5.3 節）も必要です。** 無いと、名前からカードを探せません。

#### 書き出しの種類（exports。形式 8）

ほかのサイトやアプリに合わせた書き出しを足します。種類ごとに、「書き出し」のメニューへ「テキストファイル（英語名）…」と「テキストをコピー（英語名）」が出ます。

```json
"exports": [
  {
    "id": "english",
    "label": "英語名",
    "name": "englishName",
    "lines": ["{count} {name} ({setCode})", "{count} {name}"],
    "sections": [
      { "role": "main", "heading": "Deck" },
      { "role": "side", "heading": "Sideboard" }
    ]
  }
]
```

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `id` | ○ | 重ならない名前 |
| `label` | ○ | メニューに出す名前 |
| `name` | ○ | カード名に使う `attributes` の名前（`text` だけ） |
| `nameExceptions` | | 条件に合うカードだけ、別の属性を名前に使う（下）。上から順に、最初に合ったものを使う |
| `lines` | ○ | 1 行の書き方。`{count}`（枚数）・`{name}`・`{属性の名前}`（`text` か `number`）を入れられる。値がすべてそろう最初の書き方を使う。最後の 1 つは `{count}` と `{name}` だけにする |
| `sections` | ○ | 書き出す区分の `role` と順番。`heading` は見出しの行で、飾りも含めて書く。省くと見出しを出さない |
| `otherSections` | | `sections` に無い区分の扱い。`"omit"`（省略時）は出さず、出さなかった枚数を画面で知らせる。`"include"` は、区分の名前を見出しにして後ろに出す |

- カードの種類で名前の書き方が変わるサイトには、`nameExceptions` を書きます。次の例は、ふだんは表の名前だけを使い、`layout` が `split` のカードだけ両方の名前にします。`when` の書き方は、枚数の例外などの条件と同じです。

  ```json
  "name": "frontName",
  "nameExceptions": [
    {
      "when": { "attribute": "layout", "operator": "equals", "value": "split" },
      "name": "englishName"
    }
  ]
  ```

  前に登録したカードに条件の値（`layout`）が無いときは、名前が変わり得るカードだけ詳細を取り直します。取り直せなければ `name` で書き出し、枚数を画面で知らせます。
- `name` の値が無いカードは、表示中の名前で書き出し、枚数を画面で知らせます。
- 書き出した文を読み込めるようにするには、見出しを `sectionAliases` にも書きます。

### 5.2 印刷用 PDF（proxyPdf）

```json
"proxyPdf": { "widthMm": 63, "heightMm": 88 }
```

カードの大きさを mm で書きます。A4 の余白の内側（幅 189.68、高さ 276.68）までです。余白とカードの間隔は、書き出すときに使う人が選べます（はじめは余白 10 mm・間隔なし。UniDekK 0.6.2 から）。印刷には、検索結果の `thumbnailUrl` の画像を使います。小さい画像を指していると、印刷もぼやけます。

### 5.3 足りない枚数を埋めるカード（fills。形式 8）

コストの記号の数に合わせて、決まったカードでデッキの残りを埋めます。区分の「…」に「基本土地で埋める…」のような操作が出ます。

```json
"fills": [
  {
    "id": "energy",
    "label": "基本エネルギー",
    "role": "main",
    "countBy": "costText",
    "cards": [
      { "name": "炎のエネルギー", "symbol": "R" },
      { "name": "水のエネルギー", "symbol": "W" }
    ]
  }
]
```

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `id` | ○ | 重ならない名前 |
| `label` | ○ | 操作の名前。「（label）で埋める…」と出る |
| `role` | ○ | 埋める区分の `role` |
| `countBy` | ○ | 記号を数える `attributes` の名前（`text` だけ） |
| `cards` | ○ | 埋めるカードの名前と、対応する記号 |

- 初めの合計は、構築フォーマットの `size.min` に足りない枚数です。それを、記号の数の割合で分けます。使う人は、追加の前に枚数を直せます。
- `{R}{R/W}` のような値では、`{}` の中を `/` で分けて数えます（R が 2、W が 1）。`{}` の無い値では、記号の文字がそのまま出る回数を数えます。
- 記号は、同じ役割の区分をすべて合わせて数えます。`includeRoles` で一緒に数える区分の記号も数えます。
- カードは名前から探すので、`scraping.json` の `nameLookup` も必要です。

## 6. 正規表現の制限

`pattern` と、`matches` の `value` には、`scraping.json` の正規表現の制限（[作り方](AUTHORING.md)の 9 章）に加えて、次の制限があります。

- 長さが決まらない繰り返し（`*`・`+`・`{2,}` など）は 1 つまで。
- 選択肢（`|`）と省ける部分（`?`）の組み合わせは、合わせて 64 通りまで。

長い正規表現になるときは、`list` の `separator` で分けてから `equals` で比べると簡単になります。
