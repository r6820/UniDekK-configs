# プラグインの作り方

UniDekK でカードを検索するためのプラグインを、自分で作る手順と、各ファイルの書き方です。UniDekK 0.3.0 以降が対象です。0.2.0 は形式 1 のプラグインしか読めないので、0.2.0 でも使うプラグインは `configSchemaVersion` を `1` にし、`notice` を書かないでください。

この手引きの言葉は、UniDekK 0.5.0 の画面に合わせています。それより前の画面では、次の名前です。

| この手引き | 0.4.9 まで | 0.2.0 まで |
| --- | --- | --- |
| プラグイン | カードゲームの設定 | 取得元設定 |
| テンプレート（「新しいプラグインを作る」） | ひな形（「新しい設定を作る」） | 同左 |
| フォルダから追加 | フォルダから取り込む | ファイルから取り込む |
| 追加せずに診断… | 取り込まずに診断…（0.4.6 から） | なし |
| プラグインの追加と管理… | カードゲームの追加と管理… | 取得元設定の管理… |

**UniDekK 0.5.4 からは、先に「設定」メニューの「開発者モード」を入にしてください。** 「新しいプラグインを作る」と、診断（「診断…」「追加せずに診断…」「原因を調べる…」）が出るようになります。「フォルダから追加」は、いつでも使えます。

## 1. はじめに

プラグインは、カードのデータをどこから・どう読むかを書いた 5 つの JSON ファイルです。プログラムは含みません。

| ファイル | 内容 |
| --- | --- |
| `metadata.json` | ID・名前・バージョン |
| `scraping.json` | 取得元の URL と、検索・詳細の読み方 |
| `search-form.json` | 検索欄に並べる入力項目 |
| `card-editor.json` | カードを編集する画面の項目名 |
| `deck-rules.json` | デッキの統計・構築ルール（中身は空でもよい） |

**5 つとも必要です。** 1 つでも無いと追加できません。

取得の方式は 2 つあります。

- **Web ページ（HTML）から読む**: 検索結果とカードのページの HTML から、CSS セレクタで値を取り出します。
- **JSON の API から読む**: API の応答の JSON から、パスで値を取り出します。

取得元の利用規約・API の説明を読んでください。データや画像の扱いは、取得元と権利者の案内を確かめてください。通信の間隔は、取得元が求める値より短くしないでください。

### 1.1 作れるかを確かめる

作り始める前に、取得元が次に当てはまるかを確かめてください。プラグインを書くだけでは、当てはまらない取得元には対応できません。

共通:

- `https://` で、ログインや API キーなしで読める。Cookie と認証のヘッダーは送れません。
- 検索・詳細・選択肢の URL が、同じ origin（スキーム・ホスト・ポート）にある。画像は別の origin でもかまいません。
- 検索が、ページ番号（1 ページ目、2 ページ目…）で送れる。JSON 方式では、何件目からか（`offset`）で送る API と、ページの無い API も読めます（形式 3）。次のページの印（カーソル）で送る方式には対応していません。
- 1 回の応答が 16 MB 以下で、15 秒以内に終わる。

HTML 方式:

- カードの一覧と詳細が、サーバーの返す HTML に入っている。**ブラウザの「ページのソースを表示」で、カードの名前を探してください。** 開発者ツールの要素の表示には JavaScript が後から作ったものも出るので、確かめられません。ソースに無ければ、ページが裏で読んでいる JSON の API を探し、JSON 方式で作れるかを考えます。
- 検索結果の 1 枚ずつに、詳細への URL と画像の URL がある。
- 文字コードが UTF-8 である。

JSON 方式:

- `GET` で検索できる。`POST` や GraphQL の API には対応していません。
- 検索の条件を、1 つの引数の検索式か、項目ごとの引数で送れる。
- カードが配列で返り、1 件ずつに ID と名前がある。
- 詳細の JSON の URL と画像の URL が、1 件ずつに入っているか、ID などから組み立てられる（形式 3。7 章の「URL の組み立て」）。
- 詳細の URL が、カード 1 枚の JSON を返す。

形式 3（UniDekK 0.5.0 から）で書けるようになったものには、この手引きで「形式 3」と書いています。同じように、形式 4（UniDekK 0.5.3 から）で書けるようになったものには「形式 4」、形式 5（UniDekK 0.6.0 から）で書けるようになったものには「形式 5」、形式 6（UniDekK 0.7.6 から）で書けるようになったものには「形式 6」、形式 7（UniDekK 0.9.0 から）で書けるようになったものには「形式 7」、形式 8（UniDekK 0.10.2 から）で書けるようになったものには「形式 8」と書いています。

### 1.2 サンプル

どれも [UniDekK-configs](https://github.com/r6820/UniDekK-configs) にあります。

| サンプル | プラグイン | 取得元の応答 |
| --- | --- | --- |
| HTML 方式（架空） | `sources/example-html/` | `examples/example-html/` の HTML |
| JSON 方式の最小（架空） | `sources/example-cards/` | `examples/example-cards/` の JSON |
| JSON 方式のサンプル（架空） | `sources/example-json/` | `examples/example-json/` の JSON |
| 検索式の無い API（架空、形式 3） | `sources/example-json-params/` | `examples/example-json-params/` の JSON |
| JSON 方式の実例 | `sources/mtg-scryfall/` | Scryfall の API |

HTML 方式と JSON 方式のサンプルは、同じ 3 枚のカードを、それぞれの方式で読みます。種類とコストの検索欄、両面のカード、名前からの検索、構築ルールまで入っています。JSON 方式のサンプルには、取得元から読む選択肢と並び順もあります。プラグインと応答を並べて読むと、どこを読んでいるかが分かります。条件ごとに引数が分かれた API（`q=` の検索式が無いもの）では、`example-json-params` を元にしてください。形式 3 の書き方を使い、詳細と画像の URL を組み立て、最上位が配列の応答を読みます。`example-cards` は形式 1、`example-html` と `example-json` は形式 2 です。写して形式 3 の書き方を足すときは、`metadata.json` の `configSchemaVersion` を `3` に、形式 4 の書き方を足すときは `4` に直してください。新しく作るときは、アプリのテンプレート（2 章）から始めると、初めから形式 3 になります。架空のサンプルの応答は動かないファイルなので、条件を入れても絞り込まれません。送る要求は、7.5 節の表で確かめられます。

ふつうの検索のほかに、次の応答も置いてあります。自分の取得元で同じ状況の応答を保存し、見比べてください。どれも、サンプルのプラグインのまま読んだときの結果です。

| 応答（`examples/` の中） | 状況 | アプリの読み方 |
| --- | --- | --- |
| `example-html/search-page-2.html`、`example-json/search-page-2.json` | 全 23 件の 2 ページ目 | 全 2 ページ。件数を `pageSize` の 20 で割って出す。今のページは、HTML 方式では応答から読み、JSON 方式では送った番号を使う |
| `example-html/empty.html`、`example-json/empty.json` | 0 件 | 0 件。`pageSelector` の要素と `listPath` の配列は、0 件でもある |
| `example-html/search-incomplete.html` | リンクの無いカードと、画像の無いカード | 2 枚とも結果に出ない |
| `example-json/search-incomplete.json` | ID の無いカードと、画像の無いカード | ID の無いカードを除いて警告を出す。画像の無いカードは、画像なしで出る |
| `example-html/search-changed.html` | カードの要素の `class` が変わった | 件数は 3 件のまま、カードが出ない。`listSelector` を直す |
| `example-html/maintenance.html`、`example-json/maintenance.json` | メンテナンスなど、別の内容 | エラー。`pageSelector`・`listPath` で見分ける |
| `example-json/search-warning.json` | 取得元からの警告（`warningsPath`） | カードと一緒に警告を出す |
| `example-json/error.json` | HTTP 200 で返るエラー（`response.error`） | エラー。`message` の文を出す（UniDekK 0.4.7 までは 0 件になる） |
| `example-json/error-400.json` | HTTP 400 で返る検索式の誤り（`invalidQuery`） | エラー。`message` と `warnings` の文を出す |
| `example-json/error-404.json` | HTTP 404 で返る 0 件（`emptyStatuses`） | 0 件 |

`error-400.json` と `error-404.json` のほかは、アプリでも試せます。サンプルのプラグインのフォルダを写し、`scraping.json` の `search.url`（JSON 方式は `api.searchPath`）をファイルの名前に替えて、**追加せずに診断…**（3.2 節）で選びます。この 2 つは HTTP の番号で見分けるので、ファイルを直接読んでも同じ結果になりません。

AI エージェントに作ってもらうときは、[AI エージェントにプラグインを作ってもらうとき](AI-GUIDE.md)を渡してください。

## 2. 作り始める

1. UniDekK の **設定 → プラグインの追加と管理…** を開き、「新しいプラグインを作る」の **作る…** を押します。
2. 表示する名前、取得の方式、取得元の URL を入れ、**作る** を押します。ドキュメントの `UniDekK\config` に作られます。別の場所に置くときは **ほかの場所に作る…** を押します（UniDekK 0.4.4 までは、毎回 **作る場所を選ぶ…** で選びます）。
3. 表示する名前のフォルダができ（同じ名前があれば「名前 (2)」）、その中に 5 つのファイルと `README.txt` ができます。ファイルは、そのまま検査に通る仮の内容です。

### ID について

アプリは `metadata.json` の `id` だけでプラグインを見分けます。保存したデッキのカードも、この ID でプラグインとつながります。

- テンプレートを作ると、UUID が 1 つ生成されて `id` に入ります。**`id` を変えると、別のプラグインとして扱われます。** 保存済みのデッキは元の `id` のプラグインとつながったままなので、バージョンを上げても同じ `id` を使ってください。
- ほかのプラグインを写して作るときは、`id` を必ず新しい UUID に替えてください。同じ `id` のプラグインは、同じ取得元とみなされます。アプリで新しいテンプレートを作り、その `id` を使うのが確実です。
- `id` に使える文字は、小文字の英数字・`-`・`_` です。

## 3. 確かめながら直す

1. `scraping.json` を取得元に合わせて書き換えます（4 章以降）。
2. **プラグインの追加と管理…** の「フォルダから追加」の **フォルダを選ぶ…** で、プラグインの 5 つのファイルが入ったフォルダを選びます。見えないときは「ほかの方法で追加」を開きます（UniDekK 0.7.4 から）。
   - 問題があると、`scraping.json の search.resultParser.listSelector: …` のように、ファイル名と項目の場所が出ます（最大 5 件）。
   - 通ると、取得元の確認が出ます。追加すると検索できるようになります。
3. 検索とカードの詳細を試します。直したら、同じフォルダをもう一度追加します。手元から追加するときは、バージョンを上げずに何度でも入れ替えられます。

追加すると、5 ファイルの内容がアプリの保存先に写ります。元のフォルダは動きません。ファイルを直しただけではアプリに反映されないので、直すたびに追加し直してください。アプリから 5 ファイルに戻す機能は無いので、元のフォルダは残しておいてください。

注意:

- 同じ `id` のまま `identity`（5.1 節）を変えたプラグインは、追加できません。保存済みのデッキが別のカードを指すようになるためです。プラグインを削除してから追加し直しても同じです。変えるときは、新しい `id` の別のプラグインとして作ります。
- 形の誤り（項目の不足や型の違い）があると、ファイルどうしの参照の検査まで進みません。直すと、次の問題が出ることがあります。

### 3.1 エディタで確かめる（JSON Schema）

[UniDekK-configs](https://github.com/r6820/UniDekK-configs) の `schemas/v3/` に、5 ファイルの JSON Schema があります。エディタに指定すると、項目の候補と説明が出て、書き間違いや不足をその場で見つけられます。

VS Code では、プラグインのフォルダに `.vscode/settings.json` を作ります。

```json
{
  "json.schemas": [
    { "fileMatch": ["metadata.json"], "url": "https://raw.githubusercontent.com/r6820/UniDekK-configs/main/schemas/v3/metadata.schema.json" },
    { "fileMatch": ["scraping.json"], "url": "https://raw.githubusercontent.com/r6820/UniDekK-configs/main/schemas/v3/scraping.schema.json" },
    { "fileMatch": ["search-form.json"], "url": "https://raw.githubusercontent.com/r6820/UniDekK-configs/main/schemas/v3/search-form.schema.json" },
    { "fileMatch": ["card-editor.json"], "url": "https://raw.githubusercontent.com/r6820/UniDekK-configs/main/schemas/v3/card-editor.schema.json" },
    { "fileMatch": ["deck-rules.json"], "url": "https://raw.githubusercontent.com/r6820/UniDekK-configs/main/schemas/v3/deck-rules.schema.json" }
  ]
}
```

- プラグインのファイルの中に `$schema` は書けません（知らない項目としてエラーになります）。
- `schemas/v3/` は、`configSchemaVersion` が `3` のプラグインに使います。`2` のプラグインには `schemas/v2/` を、`4` には `schemas/v4/` を、`5` には `schemas/v5/` を、`6` には `schemas/v6/` を、`7` には `schemas/v7/` を、`8` には `schemas/v8/` を使います。番号が違うと、`metadata.json` がエラーになります。
- JSON Schema で分かるのは、項目の名前と型だけです。項目どうし・ファイルどうしの参照や、9 章の制限は、3.3 節の道具か、アプリへの追加で確かめてください。

### 3.2 うまく動かないとき

まず、アプリの診断で調べます（UniDekK 0.4.6 から）。実際に検索を 1 回と、出てきたカード 1 枚の詳細を試し、どこで止まったかを出します。

- **プラグインの追加と管理…** で、使用中のプラグインの **…** から **診断…** を選びます。追加する前のプラグインは、「プラグインを作る」の **追加せずに診断…** でフォルダを選びます（UniDekK 0.7.2 までは、**診断…** は行に直接、**追加せずに診断…** は「フォルダから追加」にあります）。
- 検索の画面で、検索が失敗したとき・カードが出ないとき・警告が出たときは、結果の欄の **原因を調べる…** からも開けます（UniDekK 0.4.7 から）。最後に検索した条件が入った状態で始まります。
- 検索の条件を入れて **調べる** を押すと、送った URL と条件、`pageSelector`・`listSelector` に一致した数、項目ごとに取れた枚数、除いたカードと理由、詳細の項目、画像の URL の形が出ます。
- ファイルを直したら **もう一度調べる** を押します。フォルダを診断しているときは、ファイルを読み直して同じ条件で調べます。
- **結果をコピー…** で、結果を文（Markdown）でコピーできます。AI エージェントに渡すときに使えます。プラグインに書いた固定の値とヘッダーの値は伏せますが、取得元の応答の一部が入るので、共有する前に中身を確かめてください。

UniDekK 0.7.2 からは、画像を検索結果と詳細から 1 枚ずつと、検索欄の選択肢（`optionSources`）も、実際に取得して調べます。取得しないときは、「調べる範囲」のチェックを外します。それより前の版は、画像の URL の形だけを見て、選択肢は調べません。

前に取得した応答は使わないので、調べるたびに取得元へ要求を送ります。検索と詳細で最大 2 回、画像で最大 2 回、選択肢で URL の数だけ（10 回まで）です。始める前に、画面に最大の回数が出ます。リダイレクトがあると、その分の要求が増えます。

症状から探すときは、次の表を見ます。

| 症状 | 確かめること |
| --- | --- |
| 「存在しません」と出て追加できない | 参照の先の名前（8.4 節の表） |
| 知らない項目があると出る | 項目の名前と、書く場所（入れ子の深さ）。`pagination` は `search` の中に書く |
| 検索すると、取得元の応答が想定と違うと出る | HTML 方式は `pageSelector`、JSON 方式は `listPath` の先が配列か |
| 件数は出るのに、カードが出ない | HTML 方式は `listSelector`、`detailUrl` と `thumbnailUrl` が取れているか |
| 「情報を読み取れなかったため、結果から除きました」と出る | `identity` に並べた項目の値が空でないか |
| 画像が出ない | 画像の URL が `http(s)://` の絶対 URL になっているか（6.3 節の `resolveUrl`） |
| 2 ページ目へ進めない | `totalCount`（`totalPath`）と `pageSize`。応答に全体の件数が無い JSON の API では、`totalPath` を書かない（形式 3。7.2 節） |
| 詳細だけ読めない | `detailUrl` が `baseUrl` と同じ origin か、詳細の `name` が取れているか |
| 直したプラグインで同じ結果が出る | 応答は使い回される（既定は 5 分）。診断で調べるか、アプリを起動し直す |

### 3.3 アプリの外で検査する

[UniDekK-configs](https://github.com/r6820/UniDekK-configs) の `tools/validate.mjs` で、アプリに追加する前に 5 ファイルを検査できます。アプリへの追加と同じ処理なので、項目の名前と型だけでなく、ファイルどうしの名前の対応（8.4 節）と、安全のための制限（9 章）も分かります。Node.js 20 以降が必要です。ファイル 1 つで動くので、プラグインのフォルダの外に置いて使います。

```bash
node validate.mjs ./my-cards
```

- 問題があると、`scraping.json の api.searchPath: …` のように場所と理由を全部出し、終了コードを 1 にします。
- 追加できるけれど思ったとおりに動かないプラグインには、**警告**を出します（UniDekK 0.4.9 の道具から）。警告だけなら終了コードは 0 です。`--strict` を付けると、警告があるときも 1 にします。
- `--json` を付けると、結果を JSON で出します。`results` の 1 件ずつに `errors` と `warnings` があり、どちらも `file`（ファイル名）・`path`（項目の場所）・`message` を持ちます。場所が決まらない問題には `file` や `path` が付きません。
- 形の誤り（項目の不足や型の違い）を直すと、参照の誤りが続けて見つかることがあります。通るまで繰り返してください。
- 調べるのは、プラグインの形と名前の対応だけです。**書き換える前のテンプレートでも通ります。** 通信はしないので、取得元から実際に読めるかは、アプリの診断（3.2 節）で確かめます。
- 道具は、対応するアプリのバージョンに合わせて新しくなります。検査の終わりにバージョンが出るので、古いときは取り直してください。

警告の種類（`code` は `--json` の結果に入ります。同じ警告は、アプリの診断の画面にも出ます）:

| `code` | 内容 |
| --- | --- |
| `DETAIL_URL_NOT_DECLARED` | JSON 方式の `cardFields` に `detailUrl` が無いので、カードの詳細を開けない（7.2 節。UniDekK 0.6.1 の道具から） |
| `EMPTY_QUERY_ALWAYS_SKIPPED` | 検索式がいつも空なのに `skipEmpty` が `true` なので、検索が 1 度も送られない（7.6 節） |
| `REQUEST_FIELD_ARRAY_NOT_SENT` | 複数選べる項目を `requestFields` で送ろうとしている。その条件は送られない（7.6 節） |
| `REQUEST_FIELD_BOOLEAN_NOT_SENT` | チェックボックスを `requestFields` で送るのに、`values` に `"true"` が無い。チェックを付けても送られない（7.6 節） |
| `REQUEST_PARAM_SHARED` | 2 つの項目が、`requestFields` で同じ引数を使っていて、後の項目の値だけが送られる。両方を送るなら、後の項目に `append` を書く（警告も消える。7.6 節） |
| `VERSION_NOT_PUBLISHABLE` | `metadata.json` の `version` が、カタログを作る道具で使えない形（4 章） |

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
| `notice` | 注意書き（省略可。2000 文字まで）。「プラグインの追加と管理」の画面の「使用中のプラグイン」と、追加するときの確認の画面に出る。提供元の表示や、権利者が求める文を書く。文字だけで、改行はそのまま出る。UniDekK 0.3.0 から |
| `configSchemaVersion` | 5 ファイルの形式の番号。今は `8`（書き出しの種類・足りない枚数を埋めるカード・値段・名前で探すときに後回しにするカードを足した。UniDekK 0.10.2 から）。`7`（同じカードの宣言 `sameCard` を足した。UniDekK 0.9.0 から）。`6`（デッキ内の並べ替え `sorts` を足した。UniDekK 0.7.6 から）。`5`（デッキの区分に `create`・`defaultTarget` を足した。UniDekK 0.6.0 から）。`4`（一覧の項目を足した。0.5.3 から）、`3`（JSON 方式の書き方を広げた。0.5.0 から）、`2`（`notice` を足した。0.3.0 から）と `1` のプラグインもそのまま読める。アプリより新しい番号は読めない。使っている書き方に足りる、いちばん小さい番号にすると、古いアプリでも使える |
| `version` | このプラグインのバージョン（`0.1.0` の形）。公開した後に中身を変えたら上げる。手元で使うだけなら別の形でも追加できるが、カタログを作る道具（10 章）は `0.1.0` の形だけを受け付ける |

## 5. scraping.json（共通の項目）

| 項目 | 内容 |
| --- | --- |
| `sourceType` | `"html"` か `"json"` |
| `siteName` | 取得元の名前 |
| `baseUrl` | 取得元の URL（`https://`）。検索・詳細・選択肢の取得は、これと同じ origin（スキーム・ホスト・ポート）に限られる。画像は別の origin でもよい。パスを含むときは最後に `/` を付ける |
| `identity` | カードの版を見分ける項目の並び（5.1 節）。省略すると `["cardId"]` |
| `sameCard` | 言語やセットの違う版を、同じカードとしてまとめる項目の並び（5.1 節。形式 7）。省略可 |
| `optionSources` | 検索欄の選択肢を取得元から読む宣言（5.2 節）。省略可 |
| `nameLookup` | カード名から探す宣言（5.3 節）。省略可 |
| `variants` | 別の版を選ぶ一覧の宣言（5.4 節）。省略可 |

画像は、公開 IP のサーバーにある `http://` か `https://` の URL です。相対 URL は、HTML 方式では `resolveUrl`（6.3 節）で、JSON 方式では UniDekK 0.4.5 から自動で絶対 URL にします（0.4.4 までの JSON 方式は絶対 URL だけ）。画像の取得には、`headers` に書いたヘッダーは付きません。`Referer` が無いと画像を返さない取得元では、画像が出ません。

### 5.1 カードの同一性（identity）

検索結果のカードを見分けるための項目を並べます。並べた項目の値から、カードの鍵が作られます。デッキの保存・比較・キャッシュはすべてこの鍵を使います。

```jsonc
"identity": ["cardId"]
"identity": ["setCode", "collectorNumber", "lang"]   // 組み合わせで決まるとき
```

- 並べる項目は、検索結果の項目（HTML 方式は `search.resultParser.fields`、JSON 方式は `api.cardFields`）にあるものです。JSON 方式の `cardId` は `api.cardIdPath` から作られます。
- 取得元が 1 枚ずつに付けている、変わらない ID があれば `["cardId"]` にします。
- ID が無いときは、組み合わせると 1 枚に決まる項目を並べます（セットの記号と番号など）。
- イラスト違い・言語違いを別のカードとして扱うなら、その違いで値が変わる項目を含めます。
- 名前・テキスト・価格・画像の URL・並び順のように、後から変わりうる値は使わないでください。
- 値が空のカードは、検索結果から除かれ、警告が出ます。
- 公開した後は変えないでください。保存済みのデッキが別のカードを指すようになります。

#### 同じカードの版をまとめる（sameCard。形式 7）

`identity` は、言語やセットの違う版を 1 つずつ見分けます。`sameCard` は、そうした版を「同じカード」としてまとめる項目を並べます。登録カードの一覧・カードのメモ・優先する版が、まとめたカードごとになります。

```jsonc
"sameCard": ["oracleId"]
```

- 検索結果の項目と、詳細の項目を書けます。値は検索結果、詳細の全体、最初の面の順に探します。並べた項目の値がすべて同じ版が、同じカードになります。
- 取得元が、版によらない ID をカードに付けていれば、それを書きます。
- 省略すると、`deck-rules.json` の先頭のフォーマットの `copyLimit.groupBy` の値（無ければカード名）でまとめます。名前が同じなら同じカードになるゲームでは、書かなくてかまいません。
- 値が空の版は、値が分かるまで、名前の同じカードと仮にまとめます。同じ名前のカードが 2 枚以上あるときは、別にします。
- `identity` と違い、公開した後も変えられます。利用者の登録カードは、新しい宣言でまとめ直されます。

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
- `labelParts` は、`path`（値の場所）か `text`（固定の文字）のどちらかを並べてつなぎます。`uppercase` で大文字にします。同じ名前の候補があるときは、上の例のように ID を添えると見分けられます。送るのは `valuePath` の値だけです。
- `["Fire", "Water"]` のような文字だけの配列は、`"valuePath": "$"`、`"labelParts": [{ "path": "$" }]` と書くと読めます（形式 4）。`$` は、一覧の中の 1 つそのものです。取得元の言葉のまま出るので、日本語などに言い換えたいときは、`search-form.json` の `options` に書き並べます。形式 3 までは、オブジェクトの配列だけを読めます。
- `excludeEmpty`: `true` なら、値が空の候補を除きます（「指定なし」の行など）。
- `exclude`（JSON だけ）: `path` の値が `values` のどれかと同じ行を除きます（例: `[{ "path": "kind", "values": ["token"] }]`）。
- 取得した一覧は 7 日間（`ttlMs` で変更可）保存されます。読めない行が 1 割を超えたとき、前回の半分より少なくなったときは、前の一覧を使い続けます。

### 5.3 名前からの検索（nameLookup）

カード名だけを渡して探す方法です。デッキのテキストの読み込みと、AI エージェントからの操作で使います。書かないと、テキストを読み込めません。

```json
"nameLookup": {
  "params": { "keyword": "{name}" },
  "faceSeparator": " / "
}
```

- `params`: 検索欄の項目名 → 値。`{name}` がカード名に替わります。`{name}` を含む値が 1 つ以上必要です。値には、文字のほかに真偽値・数・文字の配列も書けます（例: 名前だけを探すチェックボックスを `true` にする）。
- `params` のキーは、`scraping.json` の検索の入力（8.4 節）にあるものです。検索欄に出さない、名前検索専用の入力を作ることもできます。
- `faceSeparator`: 名前が「表 / 裏」のようにつながるカードの区切り。最初の面の名前だけでも探せるようになります。
- `matchBy`: 省略すると、検索結果の `name` で照らし合わせます。検索結果に名前が無い取得元では `"detail"` にします。上から 10 件までの詳細を読んで照らし合わせるので、通信が増えます。
- `avoid`（形式 8）: 名前が同じでも、後回しにするカードの条件です。`field` は検索結果か詳細の項目名、`matches` はその値に当てる正規表現です。同じ名前のトークンなどがあるゲームで使います。当てはまらないカードが見つからないときだけ、当てはまるカードを使います。検索結果にある項目を使うと、通信が増えません。

```json
"nameLookup": {
  "params": { "keyword": "{name}" },
  "avoid": { "field": "kind", "matches": "^Token" }
}
```

### 5.4 別の版（variants）

同じカードの別の版（再録・言語違い・イラスト違い）を選ぶ一覧です。書かないと、「別の版を選ぶ…」は出ません。方式で書き方が違います。

HTML 方式は、カード名で検索し、詳細の名前が同じものを並べます。

```json
"variants": {
  "nameParam": "keyword",
  "searchParams": {},
  "matchDetailField": "name",
  "prefetch": false,
  "displayFields": [{ "field": "cardId", "label": "番号" }],
  "filters": []
}
```

- `nameParam`: 名前を入れる検索の引数（`search.params` のキー）。`searchParams` は、ほかに送る入力です。
- `matchDetailField` は `"name"` だけです。
- 候補の詳細を 1 枚ずつ読むので、通信が多くなります。`prefetch` を `false` にすると、利用者が一覧を開くまで探しません。

JSON 方式は、版の一覧を返す URL を取得元の応答から読みます。

```json
"variants": {
  "urlField": "printsUrl",
  "requestParams": { "order": "released" },
  "fields": { "setName": "set.name", "lang": "lang" },
  "displayFields": [
    { "field": "setName", "label": "セット" },
    { "field": "lang", "label": "言語", "labels": { "ja": "日本語", "en": "英語" } }
  ],
  "filters": [{ "field": "lang", "label": "言語", "kind": "select", "labels": { "ja": "日本語", "en": "英語" } }]
}
```

- `urlField`: 版の一覧の URL が入った項目（`api.cardFields` か `api.detailFields` のキー）。`baseUrl` と同じ origin の URL です。応答は、検索と同じ形（`api.response`）で読みます。
- `requestParams`: その URL に足す引数。
- `fields`: 版の 1 件から、`api.cardFields` のほかに読む項目。

共通:

- `displayFields`: 一覧に出す項目。`labels` で値を読みやすい名前に替えられます。
- `filters`: 絞り込み。`select` は値を選び、`distinct` は同じ値の版を 1 つにまとめます（イラスト違いだけを出すなど）。
- `marks`（省略可）: `field` の値が `value` と同じ版に、`label` の印を付けます。

## 6. scraping.json（HTML 方式）

```jsonc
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

`search` には 6.1〜6.4 節の内容（`url`・`method`・`params`・`resultParser`・`pagination`）を、`detail` には 6.5 節の内容を書きます。どれも省略できません。

`minRequestIntervalMs` は、取得元へ要求を送る最小の間隔（ミリ秒）です。

### 6.1 検索の要求（search）

```jsonc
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
| `url` | 検索のページ。`baseUrl` の後ろにつなぐパスか、同じ origin の URL |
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
- `pageSelector` は省略できますが、書くことを勧めます。省略すると、別のページが返っても 0 件として扱います。
- `listSelector`: カード 1 枚ずつの要素。
- `fields`: 1 枚の要素から取り出す項目。**`detailUrl` と `thumbnailUrl` が取れないカードは、結果に出ません。** `name` と `cardId` も書いてください。ほかの項目も自由に足せます。上から順に取り出すので、`source` で使う項目は先に書きます。

### 6.3 値の取り出し方

`fields` の各項目に書けるものです。

| 項目 | 内容 |
| --- | --- |
| `selector` | 対象の要素（CSS セレクタ）。省略するか `.` にするとカードの要素そのもの。`..` は親、`../..` はその親 |
| `attr` | 属性の値を取る（例: `href`、`src`）。省略すると要素の文字。画像が後から読まれるページでは、`src` でなく `data-src` などに URL があることがある |
| `join` | 一致した要素すべての文字を、この区切りでつなぐ |
| `remove` | 文字を取る前に、中の要素を取り除く（CSS セレクタ） |
| `trim` | 前後の空白を取る |
| `regex` | 正規表現。括弧があれば 1 番目の括弧の中身、無ければ一致した全体 |
| `resolveUrl` | 相対 URL を、`baseUrl` の後ろにつないで絶対 URL にする。`//` で始まる URL は、UniDekK 0.4.5 から取得元と同じスキームで読む |
| `type` | `"number"` にすると、数字と `-` 以外を除いて整数にする。小数点も除くので、`1.5` は `15` になる |
| `source` | 先に取り出した項目の値を使う。`regex` を組み合わせるときは、取り出す部分を必ず括弧で囲む。検索結果だけで使える |
| `strategies` | 書き方を複数並べ、最初に値が取れたものを使う |
| `fallback` | `strategies` で何も取れなかったときの値。`strategies` と一緒に書いたときだけ使われる |

正規表現には 9 章の制限があります。

### 6.4 ページ送り（pagination）

`search` の中に書きます。省略できません。

```json
"pagination": {
  "totalCount": { "selector": ".result-count", "type": "number" },
  "currentPage": { "selector": ".pagination .current", "type": "number" },
  "pageSize": 20
}
```

ここの `selector` は、ページ全体から探します。全体の件数を `pageSize` で割って、ページ数を出します。件数の出ないページでは、2 ページ目以降へ進めません。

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
- 面の中で繰り返す要素（ワザなど）は、1 つの項目にまとめられます（形式 4）。`"actions": { "containerSelector": ".action", "fields": { "name": { "selector": "b" } } }` のように、繰り返す要素と、その中の読み方を書きます。決まりは 7.3 節の「一覧の項目」と同じです。
- `parser.postProcess`: 両面のカードの名前を整えます（省略可）。書くと、内容が同じ面は 1 つにまとめられます。
  - `nameSplitter`: 名前の区切り（例: `" / "`）。すべての面の名前が同じ「A / B」なら、面ごとに A と B に分けます。
  - `joinNamesWhen`: `{ "field": "cardType", "includesAny": ["両面"] }` のように書くと、当てはまるカードは逆に、面ごとの名前を「A / B」につないでカード全体の名前にします。

## 7. scraping.json（JSON 方式）

JSON 方式は `api` の中に書きます。必ず書くのは次の 7 つで、ほかは取得元に合わせて足します。

`searchPath`・`response.listPath`・`cardIdPath`・`cardFields`・`detail.idPath`・`detail.namePath`・`detailFields`

形式 2 では、7.1〜7.3 節の例にある項目が**すべて必要です**。取得元の応答に無いものは、応答に無い名前（例: `"warnings"`）を書いておきます。

検索式を 1 つの引数で送る API は 7.1 節、条件ごとに引数が分かれている API は 7.6 節から読んでください。

### 値の場所（パス）

- `.` で区切ってたどります（例: `prices.usd`）。配列は番号で指します（例: `images.0.url`）。
- `|` で区切ると、最初に値があるものを使います（例: `image_uris.normal|card_faces.0.image_uris.normal`）。
- 名前に `.` や `|` を含む項目は指せません。

### URL の組み立て（形式 3）

`cardFields` と `detailFields` の値には、パスの代わりに `{ "url": "…" }` を書けます。

```json
"cardFields": {
  "name": "name",
  "detailUrl": { "url": "cards/{id}" },
  "thumbnailUrl": { "url": "{image}/low.webp" }
}
```

`baseUrl` が `https://cards.example/api/`、1 件が `{ "id": "a/1", "image": "https://img.example/a1" }` のとき、詳細は `https://cards.example/api/cards/a%2F1`、画像は `https://img.example/a1/low.webp` になります。

- `{…}` の中はパスです。文字列と数値を使えます。
- できた URL は `baseUrl` から解決します。
- 値は URL の 1 区切りとして変換します（`/` は `%2F`）。先頭の `{…}` だけは、URL の始まりとみなしてそのまま入れます。
- 値が 1 つでも無いか空なら、その項目は無いものとします。画像の無いカードで、壊れた URL を作りません。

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

`searchPath` は `baseUrl` から解決します。`baseUrl` が `https://cards.example/api/` のとき、`search` は `/api/search`、`/search` は `/search` になります。

- `query.syntax`: 取得元の検索式の書き方。空白を含む値は `quote` で囲みます。
- `query.syntax` の項目はすべて必要で、空の文字は書けません。使わないものは、上の例のままにします。
- `query.skipEmpty`: `true` なら、検索式が空のときは送らずに 0 件にします。`requestFields` だけで検索する取得元では `false` にします。
- `query.param` は、検索式が空でも送ります（`q=`）。検索式を使わない API では、`query` ごと省略します（形式 3。7.6 節）。
- `pagination.firstPage`: 取得元の最初のページの番号（0 か 1 など）。アプリは 1 から数え、送るときに直します。
- `pageSize`: 1 ページの件数。ページ数の計算に使います。取得元が返す件数と合わせてください。

ページの送り方は、取得元に合わせて選びます。

| `pagination` | 送る値（1 ページ 20 件の 3 ページ目） |
| --- | --- |
| `{ "param": "page", "firstPage": 1 }` | `page=3` |
| `{ "param": "offset", "firstOffset": 0 }`（形式 3） | `offset=40` |
| 書かない（形式 3） | 送らない。ページは 1 つだけになり、`pageSize` も要らない |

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

`modeField` / `modes` の例です。`colorMode` の値が `all` のときだけ、つなぎ方を `and` に変えます。`colorMode` も検索欄の項目にします。

```json
"queryFields": {
  "colors": {
    "operator": "color",
    "modeField": "colorMode",
    "modes": { "any": {}, "all": { "join": "and" } }
  }
}
```

`modes` で変えられるのは `operator`・`comparator`・`join`・`combine`・`soloValues` です。

検索式の外に付ける引数:

| 項目 | 内容 |
| --- | --- |
| `requestParams` | 常に付ける引数（例: 並び順） |
| `requestFields` | 検索欄の項目の値を、別の引数として付ける。`values` で値を置き換えられる（書いていない値は送らない）。`join`・`format`・`append` もある。検索式の無い API では、これだけで条件を送る（7.6 節） |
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
| `listPath` | カードの配列。**配列が無い応答はエラーにします**（0 件は空の配列）。応答の全体が配列なら `"$"`（形式 3。選択肢の `listPath` も同じ） |
| `totalPath` | 全体の件数。応答に無ければ省略する（形式 3。下の説明） |
| `hasMorePath` | 続きがあるか（`true` か `false`）。別の版の一覧と、`totalPath` を省略した検索で使う |
| `warningsPath` | 取得元からの警告の文字列の配列。画面に出す |
| `error` | `path` の値が `equals` と同じ応答はエラーとみなし、`messagePath` の文を出す（UniDekK 0.4.7 までは、検索では 0 件になり、文は出ない） |
| `httpErrors.emptyStatuses` | 0 件として扱う HTTP の状態（例: 検索結果 0 件を 404 で返す API） |
| `httpErrors.invalidQuery` | 検索式の誤りを返す状態と、その文の場所 |
| `cardIdPath` | 1 件の中の、カードの ID の場所 |
| `cardFields` | 検索結果の項目名 → 1 件の中のパス。`name`・`thumbnailUrl`・`detailUrl` を書く |

形式 3 では、`totalPath`・`hasMorePath`・`warningsPath`・`error`・`httpErrors`（中の `emptyStatuses`・`invalidQuery` も）を省略できます。省略すると、その仕組みは無いものとします。

**全体の件数が応答に無いとき**は、`totalPath` を省略します。受け取った件数が `pageSize` 以上なら次のページがあるとみなし、件数を「40 件以上」のように出します。`hasMorePath` があれば、その値で決めます。形式 2 のように「応答に無い名前」を `totalPath` に書くと、2 ページ目へ進めません。

### 7.3 カードの詳細

```json
"detail": { "idPath": "id", "namePath": "name", "facesPath": "faces" },
"detailFields": { "name": "name", "text": "text", "imageUrl": "imageUrl" }
```

- 詳細は、検索結果の `detailUrl` の URL から JSON を読みます。
- `facesPath` に面の配列があれば、面ごとに `detailFields` を読みます。無ければ、カード全体を 1 面とします。両面のカードが無い取得元では省略できます（形式 3）。
- 面に値が無い項目は、カード全体から読みます。`$card.` で始めると、常にカード全体から読みます。
- 名前（`namePath`）が空の応答は、詳細として受け付けません。
- 値の無い項目は、画面に出ません。

配列の値は、中身によって書き方が変わります。

| 応答の例 | 書き方 | 画面 |
| --- | --- | --- |
| `"types": ["炎", "水"]`（文字や数の配列） | `"types": "types"` | 炎、水 |
| `"attacks": [{ "name": "体当たり", "damage": 30 }]`（オブジェクトの配列） | `"attack1Name": "attacks.0.name"`、`"attack1Damage": "attacks.0.damage"` のように、番号で 1 つずつ指す | 項目ごとに 1 行。書いた番号より多い分は出ない |
| 同じ応答（形式 4） | 下の「一覧の項目」 | あるだけ全部を、1 つの項目にまとめて出す |

**一覧の項目（形式 4）**: ワザのように、カードごとに数の違うものは、`list`（一覧の場所）と `fields`（1 つずつの読み方）で書きます。

```json
"attacks": {
  "list": "attacks",
  "fields": { "cost": "cost", "name": "name", "damage": "damage", "text": "effect" }
}
```

- 面と同じ考え方です。面は、いちばん外側の一覧にあたります。面の中に一覧があれば、面ごとに読みます。`list` の場所が面に無ければ、カード全体から探します。
- 1 つずつの中に無い値は、面と違い、**カード全体から補いません**。`$card.` も使えません。
- `fields` には、パスか `{ "url": "…" }` を書きます。`["火", "水"]` のような文字だけの配列は、`$` で 1 つそのものを指します（例: `"fields": { "name": "$" }`）。一覧の中に、さらに一覧は書けません。
- 値がすべて無いものは飛ばします。読むのは、1 つの項目で 100 個までです。
- `name` と `imageUrl` は一覧にできません。`identity`・`sameCard`・`variants`・`deck-rules.json` の属性にも使えません。
- 見せ方は、`card-editor.json` の `listFields` で決めます（8.2 節）。
- 公開したプラグインの項目を一覧に変えるときは、新しい名前で足してください。保存済みのカードは、「最新情報を取得」するまで前の値のままです。

### 7.4 通信の間隔とキャッシュ

| 項目 | 内容 |
| --- | --- |
| `minRequestIntervalMs` | 要求の最小の間隔（ミリ秒） |
| `pathIntervalsMs` | パスごとの最小の間隔（例: `{ "/cards/search": 550 }`） |
| `cacheTtlMs` | 同じ応答を使い回す時間（ミリ秒） |

どれも省略できます。`minRequestIntervalMs` を省略すると 100、`cacheTtlMs` を省略すると 5 分です。

取得元が 429（要求が多すぎる）を返すと、アプリはその取得元への通信をしばらく止めます。

### 7.5 入力と、送る検索式の例

`sources/example-json/` のサンプルで、検索欄の入力から送られる引数です。`page` は、どの検索でも付きます。

| 入力 | `q`（検索式） | 使っている書き方 |
| --- | --- | --- |
| 何も入れない | （空） | `skipEmpty: false` なので送る |
| カード名「赤い 竜」 | `name:赤い name:竜` | `split: "words"` |
| 種類「道具」 | `type:道具` | `operator` だけ |
| 種類「生き物」「道具」 | `(type:生き物 OR type:道具)` | 複数の値は `or` でつなぐ |
| コスト 2〜5 | `cost>=2 cost<=5` | `rangeInput` と `comparator` |
| 両面のカードだけ | `is:double` | チェックボックスと `value` |
| セット「first」と、カード名「竜」 | `name:竜 set:first` | 条件は `queryFields` の順に並ぶ |
| 名前からの検索「赤い竜」 | `name="赤い竜"` | `nameLookup` と `quote: true` |

並び順は、検索式ではなく別の引数で送ります（`requestFields`）。「コストの小さい順」なら `sort=cost_asc` です。

自分のプラグインでも、同じ表を作ってからブラウザで URL を開くと、アプリに追加する前に検索式を確かめられます。

### 7.6 検索式の無い API（引数が分かれているもの）

`/cards?name=竜&type=creature|tool&page=1` のように、条件ごとに引数が分かれている API の書き方です（形式 3）。`query`・`queryFields`・`fixedQuery` を書かず、`requestFields` で条件を送ります。`api` の中の、検索の要求に関わる部分だけを示します。

```json
"searchPath": "cards",
"requestParams": { "limit": "20" },
"requestFields": {
  "keyword": { "param": "name" },
  "cardType": { "param": "type", "join": "|", "values": { "生き物": "creature", "道具": "tool" } },
  "cost_lower": { "param": "cost", "format": "gte:{value}" },
  "cost_upper": { "param": "cost", "format": "lte:{value}", "append": true },
  "doubleFaced": { "param": "double", "values": { "true": "1" } }
},
"pagination": { "param": "page", "firstPage": 1 },
"pageSize": 20
```

| 入力 | 送る引数 |
| --- | --- |
| 何も入れない | `limit=20` |
| カード名「竜」 | `limit=20&name=竜` |
| 種類「生き物」「道具」 | `limit=20&type=creature\|tool` |
| コスト 2〜5 | `limit=20&cost=gte:2&cost=lte:5` |
| 両面のカードだけ | `limit=20&double=1` |

（最後に `page` が付きます。実際は URL の形に変換されます。）

`requestFields` の項目:

| 項目 | 内容 |
| --- | --- |
| `param` | 送る引数の名前。`query.param` やページの引数と同じ名前は使えない |
| `values` | 値の置き換え。書いていない値は送らない |
| `join` | 複数選択の値をつなぐ文字（形式 3）。**書かないと、複数選択の値は送れない** |
| `format` | 値の前後に足す文字（形式 3）。`{value}` を 1 回だけ書く |
| `append` | `true` なら、同じ引数を上書きせずに足す（形式 3） |

- `values`、`join`、`format` の順に働きます。`format` は、つないだ後の全体に 1 回だけかかります。
- 文字の値は、そのまま送ります。空なら引数を付けません。
- チェックボックスは、`values` に `"true"`（必要なら `"false"` も）を書いたときだけ送ります。
- 同じ引数を 2 か所に書くと、後に書いた項目の値だけを送ります（`requestParams` より `requestFields` が後）。両方を送るには、後の項目に `append` を書きます。HTML 方式の `params` では、書かなくても両方を送ります。

形式 2 では `query` を省略できず、空の `q=` が必ず付きます。知らない引数や空の引数を断る API には、形式 3 を使ってください。

### 7.7 値段（prices。形式 8）

カードの値段をまとめて返す取得先があれば、デッキの合計とカードの詳細に値段を出せます。`scraping.json` の `api` に書きます。書かないと、値段の欄は出ません。

```json
"prices": {
  "source": "取得元の名前",
  "path": "/prices",
  "listKey": "cards",
  "keys": { "set": "setCode", "number": "number" },
  "batchSize": 50,
  "listPath": "data",
  "note": "第一版の値段です。",
  "currencies": [
    { "id": "usd", "label": "米ドル", "prefix": "$", "path": "prices.usd|prices.usd_foil" }
  ]
}
```

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `source` | ○ | 値段の出所の名前。値段と一緒に、取得した日時を添えて必ず画面に出る |
| `path` | ○ | 取得先。`baseUrl` と同じ origin に限る |
| `listKey` | ○ | カードを並べて送る配列の名前 |
| `keys` | ○ | 送る名前 → 検索結果か詳細の項目名。応答も、同じ名前の値で突き合わせる |
| `batchSize` | ○ | 1 回に送るカードの数（1〜100）。取得元の上限に合わせる |
| `listPath` | ○ | 応答の、カードの一覧の場所 |
| `note` | | 値段の近くに出す注記。どの版の値段かなど |
| `currencies` | ○ | 通貨の並び。`id`・`label`・`path`（値段の場所。`a|b` で、無いときの次の場所）と、省略できる `prefix`（値段の前の記号） |

- 送るのは `POST` の JSON で、`{ "cards": [{ "set": "ABC", "number": "12" }] }` のような形です。ほかの形の取得先には使えません。
- 使う人が「値段を取得」を押したときだけ送ります。24 時間以内に取った値段は、取り直しません。
- 値段は 0 以上の数か、数の文字列です。`null` や空なら「価格がありません」と出て、合計には入りません。
- 取得元が通信の間隔を決めていれば、`pathIntervalsMs` に `path` の間隔も書きます（7.4 節）。

## 8. 画面の書き方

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

- 項目の `name` は、`scraping.json` の入力（HTML 方式は `search.params` のキー、JSON 方式は `api.queryFields`・`api.requestFields` のキー）と、ふつうは同じ名前にします。対応の無い名前は、追加するときの検査でエラーになります。例外と正確な条件は 8.4 節にあります。
- `type` に使える部品: `textInput`・`checkbox`・`checkboxWithLabel`・`checkboxList`・`dropdown`・`toggleButton`・`rangeInput`・`searchableSelect`・`submitButton`。
- 選択肢は `options`（`[{ "value": "…", "label": "…" }]`）に書くか、`optionsSource` で 5.2 節の宣言の名前を指します。`searchableSelect` には `optionsSource` が必要です。
- `rangeInput` の名前を `costRange` にすると、`cost_lower` と `cost_upper` の 2 つの入力になります。`scraping.json` には、この 2 つの名前を書きます。`defaultValues` も同じです。
- `defaultValues`: 検索欄の初めの値。文字の入力と、1 つだけ選ぶ欄は `""`、複数選択は `[]`、チェックボックスは `false` にします。
- `searchableSelect` は 1 つだけ選ぶ欄です。`"multiple": true` を書くと複数選べます。どちらも、何も選んでいなければ条件を送りません。JSON 方式の `requestFields` で複数の値を送るには `join` が要ります（7.6 節）。
- `layout` の `tagName` には `div`・`span`・`label`・`h2`・`section`・`collapsible` などが使えます。`section` は `layout` の直下に置き、検索条件の区切りになります。
- `section` の `text` が見出しです。`props` に `defaultOpen`（初めから開く）・`collapseOnSearch`（検索したら閉じる）を書けます。0.5.3 からの検索の画面では、区切りは「条件」ボタンで開く欄にまとまり、検索すると欄ごと閉じます。そのため `collapseOnSearch` は、検索の画面では 0.5.1 までのアプリだけに効きます。
- `visibleWhen`（`{ "field": "名前", "equals": 値 }` か `includes`）で、ほかの項目の値に応じて表示を切り替えられます。`includes` は、複数選択の値にそれが入っているときです。隠れている項目は、初めの値で送ります。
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
| `objectFields` | オブジェクトの値を持つ項目。`entries`（中の名前 → 画面に出す名前）と `labels`（値 → 画面に出す名前） |
| `listFields` | 一覧の項目の見せ方（形式 4。下の説明） |

`labels` のほかは省略できます。

`listFields` は、7.3 節の一覧の項目を、詳細の画面でどう並べるかを書きます。

```json
"listFields": {
  "attacks": {
    "heading": ["cost", "name", "damage"],
    "body": ["text"],
    "labels": { "Grass": "草", "Colorless": "無色" }
  }
}
```

- `heading` に書いた値を 1 行に並べ、`body` に書いた値をその下に出します。どちらにも書かない値は出ません。
- 弱点のような短いものは、`body` を書かなければ、ほかの項目と同じ横並びになります。`heading` と `body` の両方を省略すると、`fields` の順に 1 行へ並べます。
- `labels` は値の言い換えです。無い値は、そのまま出します。
- 一覧の項目は、カードを編集する画面では読むだけです。

### 8.3 deck-rules.json

デッキの統計と構築ルールです。最初は空のままで構いません。

```json
{ "attributes": {}, "stats": [] }
```

統計・枚数のルール・テキストの読み書き・印刷用 PDF の書き方は、[deck-rules.json の書き方](DECK-RULES.md)にあります。

### 8.4 名前の対応の検査

追加するときと、3.3 節の道具で、ファイルどうしの名前がそろっているかを調べます。ここでいう**検索の入力**は、次の名前です。

- HTML 方式: `search.params` のキーと、`condition.field`。`value` を書いたキーは、検索欄に無くてもかまいません。`pagenum` はアプリが入れるので、検索欄に書きません。
- JSON 方式: `api.queryFields` のキー、その `modeField`、`api.requestFields` のキー。

| 書いた場所 | 存在しなければならない場所 |
| --- | --- |
| 検索の入力 | `search-form.json` の項目の `name` か、`nameLookup.params` のキー |
| `search-form.json` の項目の `name` | 検索の入力か、`visibleWhen.field`（`submitButton` は除く） |
| `nameLookup.params` のキー | 検索の入力 |
| `optionsSource` | `scraping.json` の `optionSources` のキー |
| `fieldRef` | `search-form.json` の `fields` のキー |
| `visibleWhen.field` | `search-form.json` の項目の `name` |
| `identity` | 検索結果の項目 |
| `sameCard` | 検索結果の項目か詳細の項目 |
| `nameLookup.avoid.field` | 検索結果の項目か詳細の項目 |
| `api.prices.keys` の値 | 検索結果の項目か詳細の項目 |
| `variants` の `displayFields`・`filters`・`marks` | 検索結果の項目（JSON 方式は `variants.fields` も） |
| `card-editor.json` の項目名 | 詳細の項目 |
| `deck-rules.json` の `attributes` の `field` | 詳細の項目 |

`rangeInput` の `costRange` は、`cost_lower` と `cost_upper` の 2 つの名前として調べます。

## 9. 安全のための制限

プラグインは他人に配れるので、アプリは次のものを受け付けません。

- `baseUrl` と違う origin への検索・詳細・選択肢の取得。転送（リダイレクト）の先が違う origin のときも同じです。
- 許可したもの以外のヘッダー。送れるのは `Accept`・`Accept-Language`・`Content-Type`・`User-Agent`・`Referer`・`Origin` です。
- `User-Agent` は書いても使われません。UniDekK 0.3.0 から、アプリが `UniDekK/<バージョン> (+https://github.com/r6820/UniDekK-app)` を名乗ります。
- 256 文字を超える正規表現。後方参照・先読み・後読み、入れ子の繰り返しを含む正規表現。
- 検索欄の `on…` で始まる属性や、`href`・`src`・`style`・`action` などの属性。
- 合計 8 MB を超えるプラグイン。
- `https://` でない取得元、公開 IP でない取得元。追加するときは、URL の形と、URL に直接書いた IP を確かめます。ホスト名の先の IP は、通信するときに確かめます。自分の PC で動かしたサーバー（`localhost`）は、取得元にできません。

画像は `baseUrl` と違う origin からも取得できますが、公開 IP のサーバーに限ります。

## 10. 公開する

カタログに載せると、ほかの人が UniDekK からプラグインを追加・更新できます。GitHub のリポジトリなど、`https://` で読める場所に置きます。

```text
catalog.json
sources/
  my-cards/
    versions.json
    0.1.0/
      metadata.json  scraping.json  search-form.json  card-editor.json  deck-rules.json
```

`catalog.json`（利用者が追加する URL）:

```json
{
  "schemaVersion": 1,
  "id": "my-catalog",
  "name": "私のプラグイン集",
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
      "releaseNotes": "最初のバージョン"
    }
  ]
}
```

- `versionsUrl` は `catalog.json` から、`directory` は `versions.json` からの相対パスです。フォルダの名前は `id` と違っていて構いません。
- `sha256` は 5 ファイルそれぞれの SHA-256（16 進の小文字）です。PowerShell なら `(Get-FileHash scraping.json).Hash.ToLower()` で求められます。
- **公開したバージョンの中身は変えないでください。** 一度そのバージョンを見たアプリは、中身が変わると受け付けません。直すときは `version` を上げた新しいフォルダを足します。
- 問題のあるバージョンは、消さずに `"withdrawn": "理由"` を書いて取り下げます。新しく選べなくなり、使っている人には知らせが出ます。
- 公開の前に、手元からの追加で検査に通ることを確かめてください。

### 10.1 カタログを作る道具

[UniDekK-configs](https://github.com/r6820/UniDekK-configs) の `tools/catalog.mjs` で、上のファイルを作れます。Node.js 20 以降が必要です。ファイル 1 つで動くので、自分のリポジトリに写して使います。

```bash
node catalog.mjs init my-catalog 私のプラグイン集              # 最初の 1 回。catalog.json と .gitattributes を作る
node catalog.mjs add ./my-cards --notes 最初のバージョン         # プラグインのフォルダを、新しいバージョンとして足す
node catalog.mjs check                                   # 一覧・バージョン・ハッシュが合っているかを確かめる
node catalog.mjs check --since origin/main               # 公開したバージョンを変えていないかも確かめる
```

- `add` は、`metadata.json` の `version` のフォルダを作って 5 ファイルを写し、ハッシュを計算して、2 つの一覧を直します。元のフォルダは変えません。
- プラグインを直したら、`version` を上げてからもう一度 `add` します。同じバージョンや古いバージョン、`identity` を変えたプラグインは足せません。
- カタログの中のフォルダの名前は、プラグインのフォルダの名前になります。半角の英数字でないときは、`--folder my-cards` で決めます。
- `check --since` には、公開済みの内容を指すコミットかブランチを書きます。そのときのカタログにあったプラグインとバージョンを、プラグインの `id` で今のものと比べ、消えたものと中身が変わったものを知らせます。プラグインをやめるときは、カタログから消さずに、バージョンに `withdrawn` を書きます。
- 改行コードが変わるとハッシュが合わなくなります。`add` は LF にそろえて写し、`init` は Git に変換させない `.gitattributes` を作ります。
- 5 ファイルの中身の検査はしません。`add` の前に `validate.mjs`（3.3 節）で検査し、アプリに追加して確かめてください。

例として、[UniDekK-configs](https://github.com/r6820/UniDekK-configs) の `sample-catalog.json` と `sources/` があります。
