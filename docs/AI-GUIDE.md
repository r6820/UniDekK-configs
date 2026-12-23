# AI エージェントに設定を作ってもらうとき

コードを書ける AI エージェント（Claude Code、Codex など）に、UniDekK のカードゲームの設定を作ってもらうための案内です。前半は頼む人、後半はエージェントが読みます。

## 頼む人へ

1. 取得元の URL と、検索したい条件（名前・種類・コストなど）を決めます。
2. UniDekK の **カードゲームの追加と管理… → 新しい設定を作る** で、ひな形を作ります。設定の ID もここで決まります。
3. ひな形のフォルダでエージェントを起動し、次のように頼みます。

   ```text
   https://raw.githubusercontent.com/r6820/UniDekK-configs/main/docs/AI-GUIDE.md を読んで、
   このフォルダの UniDekK の設定を完成させてください。
   取得元: https://cards.example/（カード検索のページ、または API の説明の URL）
   検索したい条件: 名前、種類、コスト
   ```

4. できたフォルダを UniDekK に取り込み、検索・詳細・画像を自分で確かめます。エージェントは UniDekK の画面を操作できないので、**取り込みの検査と実際の表示は、人が確かめるまで分かりません**。エラーが出たら、その文をそのままエージェントに渡します。

## エージェントへ

### 読むもの

| 順 | 文書 | 使いどころ |
| --- | --- | --- |
| 1 | [設定の作り方](AUTHORING.md) | 全体。1.1 節（作れるかを確かめる）を最初に読む |
| 2 | 近い方式の見本 | 下の表 |
| 3 | [deck-rules.json の書き方](DECK-RULES.md) | 統計と構築の決まりを書くとき |

| 取得元 | 写す元にする見本 |
| --- | --- |
| HTML のページ | `sources/example-html/` と `examples/example-html/` |
| JSON の API | `sources/example-json/` と `examples/example-json/` |
| JSON の API で、大きな実例が要るとき | `sources/mtg-scryfall/` の最新の版 |

### 守ること

- 手引きと JSON Schema に無い項目を書かない。知らない項目が 1 つでもあると取り込めない。
- `metadata.json` の `id` は、ひな形の値をそのまま使う。見本や、ほかの設定の `id` を写さない。
- 取得元が対応できない形（ログインが要る、JavaScript が一覧を作る、`POST` の JSON API など）なら、設定で無理に合わせず、どの条件に当てはまらないかを伝えて止める。
- 取得元の利用規約と API の説明の場所を、頼んだ人に伝える。求められている通信の間隔があれば、`minRequestIntervalMs`（JSON 方式は `api` の中）に反映する。
- 応答の形を想像で書かない。実際の応答を少しだけ取り、保存したものを見て書く。同じ応答を何度も取り直さない。
- 実際の応答で確かめていない項目を、できたものとして報告しない。

### 進め方

1. **作れるかを確かめる。** 手引きの 1.1 節を 1 つずつ見る。HTML 方式は、JavaScript を動かさずに取ったページ（`curl` など）にカード名があるかを見る。
2. **応答を保存する。** 次の 5 つがあると、ほとんどの項目を確かめられる: ふつうの検索、2 ページ目、0 件の検索、1 面のカードの詳細、両面のカードの詳細。設定のフォルダの外に置く。
3. **`identity` を決める。** 公開した後は変えられない。変わらない ID があれば `["cardId"]`（手引きの 5.1 節）。
4. **`scraping.json` を書く。** 名前だけの検索 → 詳細 → ほかの条件 → 0 件とエラーの順に足す。
5. **`search-form.json` を書く。** 項目の `name` を `scraping.json` の入力とそろえる（手引きの 8.4 節）。
6. **`card-editor.json` と `deck-rules.json` を書く。** 決まりが分からなければ、`deck-rules.json` は `{ "attributes": {}, "stats": [] }` のままにし、推測で書かない。
7. **下の検査をする。**

### 検査

JSON Schema で、項目の名前・型・不足を調べる（Node.js が要る）。5 ファイルそれぞれについて行う。

```bash
base=https://raw.githubusercontent.com/r6820/UniDekK-configs/main/schemas/v2
for name in metadata scraping search-form card-editor deck-rules; do
  curl -fsSL -o "/tmp/$name.schema.json" "$base/$name.schema.json"
  npx --yes ajv-cli@5 validate --spec=draft2020 --strict=false --all-errors --errors=text \
    -s "/tmp/$name.schema.json" -d "$name.json"
done
```

`unknown format "starts_with" ignored` という表示は、問題ではない。

JSON Schema で分からないことは、次のように調べる。

- **名前の対応**: 手引きの 8.4 節の表を、上から 1 行ずつ照らす。取り込めない原因で多い。
- **値の取り出し**: 保存した応答に、CSS セレクタかパスを当てる。検索結果の全件で `identity` の項目・`name`・`thumbnailUrl`・`detailUrl` が空でないことと、件数が画面の件数と合うことを見る。
- **検索の要求**: 入力の例ごとに、送る URL を書き出す（JSON 方式は手引きの 7.5 節の表と同じ形）。取得元で実際に絞り込めるかを 1 つずつ確かめる。
- **安全のための制限**: 手引きの 9 章。使えない正規表現（先読みなど）と、別の origin への通信が無いかを見る。

### 報告すること

- 作れなかった条件と、その理由。
- 項目ごとに、実際の応答で確かめたか、確かめていないか。
- 人に確かめてほしいこと: UniDekK への取り込み、検索・2 ページ目・0 件・詳細・画像の表示。
- 取得元の利用規約と API の説明の URL。

ほかの人に配るときは、手引きの 10 章を読む。頼まれていなければ、公開はしない。
