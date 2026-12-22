# 取得元設定の作り方

UniDekK でカードを検索するための「取得元設定」（アプリの画面では「カードゲームの設定」）を、自分で作る手順と、各ファイルの書き方です。UniDekK 0.3.0 以降が対象です。0.2.0 は形式 1 の設定しか読めないので、0.2.0 でも使う設定は `configSchemaVersion` を `1` にし、`notice` を書かないでください。0.2.0 までは、メニューの名前が「取得元設定の管理…」、取り込みが「ファイルから取り込む」です。

## 1. はじめに

取得元設定は、カードのデータをどこから・どう読むかを書いた 5 つの JSON ファイルです。

| ファイル | 内容 |
| --- | --- |
| `metadata.json` | ID・名前・版 |
| `scraping.json` | 取得元の URL と、検索・詳細の読み方 |
| `search-form.json` | 検索欄に並べる入力項目 |
| `card-editor.json` | カードを編集する画面の項目名 |
| `deck-rules.json` | デッキの統計・構築の決まり（無くても動く） |

取得の方式は 2 つあります。

- **Web ページ（HTML）から読む**: 検索結果とカードのページの HTML から、CSS セレクタで値を取り出します。
- **JSON の API から読む**: API の応答の JSON から、パスで値を取り出します。

取得元の利用規約を必ず読んでください。プログラムからの取得を禁じているサイトの設定は作らないでください。通信の間隔は、取得元が求める値より短くしないでください。

## 2. 作り始める

1. UniDekK の **設定 → カードゲームの追加と管理…** を開き、「新しい設定を作る」の **作る…** を押します。
2. 表示する名前、取得の方式、取得元の URL を入れ、**作る場所を選ぶ…** でフォルダを作る場所を選びます。
3. 選んだ場所に表示する名前のフォルダができ（同じ名前があれば「名前 (2)」）、その中に 5 つのファイルと `README.txt` ができます。ファイルは、そのまま検査に通る仮の内容です。

### ID について

アプリは `metadata.json` の `id` だけで設定を見分けます。保存したデッキのカードも、この ID で設定とつながります。

- ひな形を作ると、UUID が 1 つ生成されて `id` に入ります。**`id` を変えると、別の設定として扱われます。** 保存済みのデッキは元の `id` の設定とつながったままなので、版を上げても同じ `id` を使ってください。
- ほかの設定を写して作るときは、`id` を必ず新しい UUID に替えてください。同じ `id` の設定は、同じ取得元とみなされます。アプリで新しいひな形を作り、その `id` を使うのが確実です。
- `id` に使える文字は、小文字の英数字・`-`・`_` です。

## 3. 確かめながら直す

1. `scraping.json` を取得元に合わせて書き換えます（4 章以降）。
2. **カードゲームの追加と管理… → フォルダから取り込む → フォルダを選ぶ…** で、5 つの設定ファイルが入ったフォルダを選びます。
   - 問題があると、`scraping.json の search.resultParser.listSelector: …` のように、ファイル名と項目の場所が出ます（最大 5 件）。
   - 通ると、取得先の確認が出ます。追加すると検索できるようになります。
3. 検索とカードの詳細を試します。直したら、同じフォルダをもう一度取り込みます。手元から取り込むときは、版を上げずに何度でも入れ替えられます。

注意:

- 同じ `id` のまま `identity`（3.3 節）を変えた設定は、取り込めません。保存済みのデッキが別のカードを指すようになるためです。設定を削除してから取り込み直しても同じです。変えるときは、新しい `id` の別の設定として作ります。
- 形の誤り（項目の不足や型の違い）があると、ファイルどうしの参照の検査まで進みません。直すと、次の問題が出ることがあります。

## 4. metadata.json

```json
{
  "id": "0b7a4a61-2c1f-4a3b-9a57-3f1d2b6c8e90",
  "name": "自作のカードゲーム",
  "description": "",
  "notice": "カードのデータは〇〇から取得しています。",
  "configSchemaVersion": 2,
  "version": "0.1.0"
}
```

| 項目 | 内容 |
| --- | --- |
| `id` | 2 章を参照 |
| `name` | 画面に出す名前 |
| `description` | 説明（省略可） |
| `notice` | 注意書き（省略可。2000 文字まで）。「カードゲームの追加と管理」の画面の「使用中の設定」と、追加するときの確認の画面に出る。提供元の表示や、権利者が求める文を書く。文字だけで、改行はそのまま出る。UniDekK 0.3.0 から |
| `configSchemaVersion` | 5 ファイルの形式の番号。今は `2`（`notice` を足した）。`1` の設定もそのまま読める。アプリより新しい番号は読めない |
| `version` | この設定の版（`0.1.0` の形）。公開した後に中身を変えたら上げる |

## 5. scraping.json（共通の項目）

| 項目 | 内容 |
| --- | --- |
| `sourceType` | `"html"` か `"json"` |
| `siteName` | 取得元の名前 |
| `baseUrl` | 取得元の URL（`https://`）。検索・詳細・選択肢・画像の取得は、これと同じ origin（スキーム・ホスト・ポート）に限られる |
| `identity` | 同じカードとみなす項目の並び（3.3 節）。省略すると `["cardId"]` |
| `optionSources` | 検索欄の選択肢を取得元から読む宣言（5.2 節）。省略可 |

### 5.1 カードの同一性（identity）

検索結果のカードを見分けるための項目を並べます。並べた項目の値から、カードの鍵が作られます。デッキの保存・比較・キャッシュはすべてこの鍵を使います。

```json
"identity": ["cardId"]
"identity": ["setCode", "collectorNumber", "lang"]
```

- 並べる項目は、検索結果の項目（HTML 方式は `search.resultParser.fields`、JSON 方式は `api.cardFields`）にあるものです。JSON 方式の `cardId` は `api.cardIdPath` から作られます。
- 値が空のカードは、検索結果から除かれ、警告が出ます。
- 公開した後は変えないでください。保存済みのデッキが別のカードを指すようになります。

### 5.2 選択肢の取得（optionSources）

セット名の一覧など、検索欄の選択肢を取得元から読みます。`search-form.json` の項目の `optionsSource` に名前を書いて使います。

```json
"optionSources": {
  "sets": {
    "type": "json",
    "path": "/sets",
    "listPath": "data",
    "valuePath": "code",
    "labelParts": [{ "path": "name" }, { "text": " (" }, { "path": "code", "uppercase": true }, { "text": ")" }]
  }
}
```

- `path` は `/` で始まる、取得元と同じ origin のパスです。
- HTML の場合は `"type": "html"` とし、`selector`・`valueAttribute`・`labelAttribute`（省略すると要素の文字）を書きます。
- 取得した一覧は 7 日間（`ttlMs` で変更可）保存されます。読めない行が 1 割を超えたとき、前回の半分より少なくなったときは、前の一覧を使い続けます。

## 6. scraping.json（HTML 方式）

```json
{
  "sourceType": "html",
  "siteName": "自作のカードゲーム",
  "baseUrl": "https://cards.example/",
  "identity": ["cardId"],
  "minRequestIntervalMs": 1000,
  "search": { … },
  "detail": { … }
}
```

`minRequestIntervalMs` は、取得元へ要求を送る最小の間隔（ミリ秒）です。

### 6.1 検索の要求（search）

```json
"search": {
  "url": "/search",
  "method": "GET",
  "params": {
    "keyword": { "target": "q" },
    "pagenum": { "target": "page", "defaultValue": "1" }
  },
  …
}
```

| 項目 | 内容 |
| --- | --- |
| `url` | 検索のページ。`baseUrl` からの相対パスか、同じ origin の URL |
| `method` | `GET`（引数を URL に付ける）か `POST`（引数を本文で送る） |
| `contentType` | `POST` の本文の種類（例: `application/x-www-form-urlencoded`） |
| `headers` | 送るヘッダー（9 章の制限あり） |
| `params` | 送る引数。キーは検索欄の項目名（`search-form.json` の `name`） |

`params` の各項目:

| 項目 | 内容 |
| --- | --- |
| `target` | 取得元に送る引数の名前 |
| `value` | 入力によらず送る固定の値 |
| `defaultValue` | 入力が無いときの値 |
| `type` | `"array"` にすると、複数選択の値を同じ名前で並べて送る |
| `condition` | `{ "field": "項目名", "equals": 値 }` のときだけ送る |

`pagenum` はページ番号で、アプリが 1 から数えて渡します。空の入力は送りません。

### 6.2 検索結果の読み方（resultParser）

```json
"resultParser": {
  "pageSelector": "#results",
  "listSelector": "#results .card",
  "fields": {
    "detailUrl": { "selector": "a", "attr": "href", "resolveUrl": true },
    "cardId": { "source": "detailUrl", "regex": "/cards/([^/?#]+)" },
    "name": { "selector": ".card-name", "trim": true },
    "thumbnailUrl": { "selector": "img", "attr": "src", "resolveUrl": true }
  }
}
```

- `pageSelector`: 0 件のときも検索結果のページに必ずある要素。無いときは、メンテナンスの画面など別のページとみなしてエラーにします。
- `listSelector`: カード 1 枚ずつの要素。
- `fields`: 1 枚の要素から取り出す項目。**`detailUrl` と `thumbnailUrl` が取れないカードは、結果に出ません。** `name` と `cardId` も書いてください。ほかの項目も自由に足せます。

### 6.3 値の取り出し方

`fields` の各項目に書けるものです。

| 項目 | 内容 |
| --- | --- |
| `selector` | 対象の要素（CSS セレクタ）。省略するとカードの要素そのもの。`..` は親 |
| `attr` | 属性の値を取る（例: `href`、`src`）。省略すると要素の文字 |
| `join` | 一致した要素すべての文字を、この区切りでつなぐ |
| `remove` | 文字を取る前に、中の要素を取り除く（CSS セレクタ） |
| `trim` | 前後の空白を取る |
| `regex` | 正規表現。括弧があれば 1 番目の括弧の中身、無ければ一致した全体 |
| `resolveUrl` | 相対 URL を `baseUrl` から絶対 URL にする |
| `type` | `"number"` にすると、数字以外を除いて整数にする |
| `source` | 先に取り出した項目の値を使う（`regex` と組み合わせる）。検索結果だけで使える |
| `strategies` | 書き方を複数並べ、最初に値が取れたものを使う |
| `fallback` | `strategies` で何も取れなかったときの値 |

正規表現には 9 章の制限があります。

### 6.4 ページ送り（pagination）

```json
"pagination": {
  "totalCount": { "selector": ".result-count", "type": "number" },
  "currentPage": { "selector": ".pagination .current", "type": "number" },
  "pageSize": 20
}
```

ここの `selector` は、ページ全体から探します。全体の件数を `pageSize` で割って、ページ数を出します。

### 6.5 カードの詳細（detail）

```json
"detail": {
  "idFromUrl": { "regex": "/cards/([^/?#]+)", "group": 1 },
  "parser": {
    "containerSelector": ".card-detail",
    "fields": {
      "name": { "selector": ".card-name", "trim": true },
      "text": { "selector": ".card-text", "trim": true },
      "imageUrl": { "selector": "img", "attr": "src", "resolveUrl": true }
    }
  }
}
```

- 詳細は、検索結果の `detailUrl` のページから読みます。
- `idFromUrl`: 詳細の URL から `cardId` を取り出す正規表現と、括弧の番号。
- `containerSelector`: カードの面 1 つずつの要素。両面のカードなら 2 つ一致させます。
- `fields`: 面ごとに取り出す項目。**`name` は必須です。** 名前が取れないページは、詳細として受け付けません。`imageUrl` は画像、`text` などはカードの欄として画面に出ます。
- `headers`: 詳細の要求に付けるヘッダー（省略可）。
- `parser.postProcess`: 面ごとの名前を「A / B」の形で分けたりつないだりします（`nameSplitter`、`joinNamesWhen`）。

## 7. scraping.json（JSON 方式）

JSON 方式は `api` の中に書きます。値の場所は**パス**で書きます。

- `.` で区切ってたどります（例: `prices.usd`）。配列は番号で指します（例: `images.0.url`）。
- `|` で区切ると、最初に値があるものを使います（例: `image_uris.normal|card_faces.0.image_uris.normal`）。

### 7.1 検索の要求

```json
"searchPath": "search",
"query": {
  "param": "q",
  "skipEmpty": false,
  "syntax": {
    "conditionJoin": " ", "and": " AND ", "or": " OR ",
    "groupStart": "(", "groupEnd": ")",
    "quote": "\"", "escapedQuote": "\\\"",
    "defaultComparator": ":"
  }
},
"queryFields": { "keyword": { "operator": "name" } },
"pagination": { "param": "page", "firstPage": 1 },
"pageSize": 20
```

アプリは、検索欄の入力から検索式を 1 つ組み立て、`query.param` の引数で `searchPath` に送ります。上の例で「赤い竜」と入れると `q=name:赤い竜`、「赤い 竜」なら `q=name:"赤い 竜"` を送ります（実際は URL の形に変換されます）。

- `query.syntax`: 取得元の検索式の書き方。空白を含む値は `quote` で囲みます。
- `query.skipEmpty`: `true` なら、条件が無いときは送らずに 0 件にします。
- `pagination.firstPage`: 取得元の最初のページの番号（0 か 1 など）。アプリは 1 から数え、送るときに直します。
- `pageSize`: 1 ページの件数。ページ数の計算に使います。

`queryFields` は、検索欄の項目ごとの条件の作り方です。キーは検索欄の項目名です。

| 項目 | 内容 |
| --- | --- |
| `operator` | 条件の名前（例: `name`、`type`） |
| `comparator` | 名前と値の間（省略すると `defaultComparator`） |
| `quote` | 常に引用符で囲む |
| `join` | 複数の値を `or`（既定）か `and` でつなぐ |
| `split` | `"words"` にすると、空白で区切った語ごとの条件にする（既定は `and`） |
| `combine` | 複数の値を 1 つの値につなげる（例: 色の `WU`）。`soloValues` はつなげない値 |
| `value` | チェックボックスが入っているときだけ、この値の条件を足す |
| `aliases` | 入力の別名（例: 日本語のタイプ → 英語のタイプ）。両方の条件を `or` でつなぐ |
| `raw` | 入力をそのまま検索式として使う（ほかの項目とは同時に使えない） |
| `modeField` / `modes` | 別の項目の値に応じて、上の書き方を切り替える |

検索式の外に付ける引数:

| 項目 | 内容 |
| --- | --- |
| `requestParams` | 常に付ける引数（例: 並び順） |
| `requestFields` | 検索欄の項目の値を、別の引数として付ける。`values` で値を置き換えられる |
| `fixedQuery` | 常に検索式に足す条件 |
| `headers` | 送るヘッダー（9 章の制限あり） |

### 7.2 応答の読み方

```json
"response": {
  "listPath": "items",
  "totalPath": "total",
  "hasMorePath": "hasMore",
  "warningsPath": "warnings",
  "error": { "path": "error", "equals": true, "messagePath": "message" }
},
"httpErrors": {
  "emptyStatuses": [],
  "invalidQuery": { "statuses": [400], "messagePath": "message", "warningsPath": "warnings" }
},
"cardIdPath": "id",
"cardFields": { "name": "name", "thumbnailUrl": "thumbnailUrl", "detailUrl": "detailUrl" }
```

| 項目 | 内容 |
| --- | --- |
| `listPath` | カードの配列。**配列が無い応答はエラーにします**（0 件は空の配列） |
| `totalPath` | 全体の件数。無ければその応答の件数 |
| `hasMorePath` | 続きがあるか（別の版の一覧で使う） |
| `warningsPath` | 取得元からの警告の文字列の配列。画面に出す |
| `error` | `path` の値が `equals` と同じ応答はエラーとみなし、`messagePath` の文を使う |
| `httpErrors.emptyStatuses` | 0 件として扱う HTTP の状態（例: 検索結果 0 件を 404 で返す API） |
| `httpErrors.invalidQuery` | 検索式の誤りを返す状態と、その文の場所 |
| `cardIdPath` | 1 件の中の、カードの ID の場所 |
| `cardFields` | 検索結果の項目名 → 1 件の中のパス。`name`・`thumbnailUrl`・`detailUrl` を書く |

### 7.3 カードの詳細

```json
"detail": { "idPath": "id", "namePath": "name", "facesPath": "faces" },
"detailFields": { "name": "name", "text": "text", "imageUrl": "imageUrl" }
```

- 詳細は、検索結果の `detailUrl` の URL から JSON を読みます。
- `facesPath` に面の配列があれば、面ごとに `detailFields` を読みます。無ければ、カード全体を 1 面とします。
- 面に値が無い項目は、カード全体から読みます。`$card.` で始めると、常にカード全体から読みます。
- 名前（`namePath`）が空の応答は、詳細として受け付けません。

### 7.4 通信の間隔とキャッシュ

| 項目 | 内容 |
| --- | --- |
| `minRequestIntervalMs` | 要求の最小の間隔（ミリ秒） |
| `pathIntervalsMs` | パスごとの最小の間隔（例: `{ "/cards/search": 550 }`） |
| `cacheTtlMs` | 同じ応答を使い回す時間（ミリ秒） |

取得元が 429（要求が多すぎる）を返すと、アプリはその取得元への通信をしばらく止めます。

## 8. 画面の設定

### 8.1 search-form.json

検索欄の入力項目（`fields`）と、その並べ方（`layout`）です。

```json
{
  "defaultValues": { "keyword": "" },
  "fields": {
    "keyword": { "type": "textInput", "name": "keyword", "placeholder": "カード名" },
    "submitButton": { "type": "submitButton", "id": "submitButton", "label": "検索", "controller": false }
  },
  "layout": [
    { "tagName": "div", "className": "search-keyword-row", "children": [
      { "tagName": "field", "fieldRef": "keyword" },
      { "tagName": "field", "fieldRef": "submitButton" }
    ] }
  ]
}
```

- 項目の `name` は、`scraping.json` の入力（HTML 方式は `search.params` のキー、JSON 方式は `api.queryFields`・`api.requestFields` のキー）と一致させます。**どちらかにしか無い名前は、検査でエラーになります。**
- `type` に使える部品: `textInput`・`checkbox`・`checkboxWithLabel`・`checkboxList`・`dropdown`・`toggleButton`・`rangeInput`・`searchableSelect`・`submitButton`。
- 選択肢は `options`（`[{ "value": "…", "label": "…" }]`）に書くか、`optionsSource` で 5.2 節の取得元の名前を指します。`searchableSelect` には `optionsSource` が必要です。
- `rangeInput` の名前を `costRange` にすると、`cost_lower` と `cost_upper` の 2 つの入力になります。
- `layout` の `tagName` には `div`・`span`・`label`・`h2`・`section`・`collapsible` などが使えます。`section` は `layout` の直下に置き、検索条件の区切りになります。
- `visibleWhen`（`{ "field": "名前", "equals": 値 }` か `includes`）で、ほかの項目の値に応じて表示を切り替えられます。
- `on` で始まる属性、`href`・`src`・`style` などは書けません（9 章）。

### 8.2 card-editor.json

カードを編集する画面の項目名などです。キーは詳細の項目（HTML 方式は `detail.parser.fields`、JSON 方式は `api.detailFields`）です。

| 項目 | 内容 |
| --- | --- |
| `labels` | 項目名（必須） |
| `fieldOrder` | 並べる順 |
| `excludedFields` | 編集画面に出さない項目 |
| `readonlyFields` | 書き換えられない項目 |
| `multiline` | 複数行で編集する項目と行数 |
| `numberFields` | 数の項目（`min`・`max`・`step`） |
| `selectFields` | 選択肢から選ぶ項目 |
| `placeholders` | 入力欄の案内 |

### 8.3 deck-rules.json

デッキの統計と構築の決まりです。最初は空のままで構いません。

```json
{ "attributes": {}, "stats": [] }
```

- `attributes`: 詳細の項目から、デッキで数える属性を作ります（`text`・`number`・`list`）。
- `stats`: 属性の統計のグラフ（`histogram` か `bars`）。
- `formats`: 構築の決まり（枚数・同名カードの上限など）。各フォーマットの `id` はデッキとワークスペースが覚えているので、公開した後は変えないでください。消したり変えたりすると、そのフォーマットのデッキは検査できなくなり、利用者は選び直す必要があります。
- `textIO`: デッキのテキストの読み書き。`proxyPdf`: 印刷用 PDF の大きさ。

これらの詳しい書き方は、今後この文書に足します。

## 9. 安全のための制限

設定は他人に配れるので、アプリは次のものを受け付けません。

- `baseUrl` と違う origin への検索・詳細・選択肢の取得。
- 許可したもの以外のヘッダー。送れるのは `Accept`・`Accept-Language`・`Content-Type`・`User-Agent`・`Referer`・`Origin` です。
- `User-Agent` は書いても使われません。UniDekK 0.3.0 から、アプリが `UniDekK/<版> (+https://github.com/r6820/UniDekK-app)` を名乗ります。
- 256 文字を超える正規表現。後方参照・先読み・後読み、入れ子の繰り返しを含む正規表現。
- 検索欄の `on…` で始まる属性や、`href`・`src`・`style`・`action` などの属性。
- 合計 8 MB を超える設定。
- `https://` でない取得元、公開 IP でない取得元（手元から取り込むときも確かめます）。

## 10. 公開する

カタログに載せると、ほかの人が UniDekK から設定を追加・更新できます。GitHub のリポジトリなど、`https://` で読める場所に置きます。

```text
catalog.json
sources/
  my-cards/
    versions.json
    0.1.0/
      metadata.json  scraping.json  search-form.json  card-editor.json  deck-rules.json
```

`catalog.json`（利用者が登録する URL）:

```json
{
  "schemaVersion": 1,
  "id": "my-catalog",
  "name": "私の設定集",
  "sources": [
    { "id": "<metadata.json の id>", "name": "自作のカードゲーム", "versionsUrl": "sources/my-cards/versions.json" }
  ]
}
```

`versions.json`:

```json
{
  "schemaVersion": 1,
  "sourceId": "<metadata.json の id>",
  "versions": [
    {
      "version": "0.1.0",
      "configSchemaVersion": 2,
      "directory": "0.1.0/",
      "sha256": { "metadata.json": "…", "scraping.json": "…", "search-form.json": "…", "card-editor.json": "…", "deck-rules.json": "…" },
      "releaseNotes": "最初の版"
    }
  ]
}
```

- `versionsUrl` は `catalog.json` から、`directory` は `versions.json` からの相対パスです。フォルダの名前は `id` と違っていて構いません。
- `sha256` は 5 ファイルそれぞれの SHA-256（16 進の小文字）です。PowerShell なら `(Get-FileHash scraping.json).Hash.ToLower()` で求められます。
- **公開した版の中身は変えないでください。** 一度その版を見たアプリは、中身が変わると受け付けません。直すときは `version` を上げた新しいフォルダを足します。
- 問題のある版は、消さずに `"withdrawn": "理由"` を書いて取り下げます。新しく選べなくなり、使っている人には知らせが出ます。
- 公開の前に、手元からの取り込みで検査に通ることを確かめてください。

例として、[UniDekK-configs](https://github.com/r6820/UniDekK-configs) の `sample-catalog.json` と `sources/example-cards/` があります。
