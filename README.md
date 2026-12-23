# UniDekK-configs

カード検索・デッキ構築アプリ [UniDekK](https://github.com/r6820/UniDekK-app) のカードゲームの設定（取得元設定）を配布するリポジトリです。

## カタログ

| ファイル | 内容 |
| --- | --- |
| `sample-catalog.json` | 動作を試すためのサンプル |
| `catalog.json` | カードゲームの設定の一覧 |

カタログの URL:

```text
https://raw.githubusercontent.com/r6820/UniDekK-configs/main/catalog.json
```

サンプルの URL:

```text
https://raw.githubusercontent.com/r6820/UniDekK-configs/main/sample-catalog.json
```

- `sources/<取得元のフォルダ>/versions.json` は取得元ごとの版一覧です。
- `sources/<取得元のフォルダ>/<version>/` に5つの設定 JSON を配置します。
- 公開済みの版は内容を変更せず、新しい版を追加します。問題のある版は `versions.json` の `withdrawn` に理由を書いて取り下げます。
- 動作を試すためのサンプルだけは、最新の版だけを残します。番号は使い回しません。

## 収録内容

| カードゲーム | 取得元 | カタログ | 対応する UniDekK |
| --- | --- | --- | --- |
| マジック：ザ・ギャザリング | [Scryfall](https://scryfall.com) の API | `catalog.json` | 0.3.0 以降 |
| サンプルカードゲーム（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.1.0 以降 |
| HTML 方式の見本（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.3.0 以降 |
| JSON 方式の見本（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.3.0 以降 |

このリポジトリには設定ファイルだけがあり、カードの画像やテキストは入っていません。カードの情報は、アプリが取得元から取得します。

### マジック：ザ・ギャザリング

- カードのデータと画像は Scryfall から取得します。Scryfall の公認を受けたものではありません。データと画像の扱いは [Scryfall の API の説明](https://scryfall.com/docs/api)、カードの権利は [Wizards of the Coast のファンコンテンツ・ポリシー](https://company.wizards.com/ja/legal/fancontentpolicy) をご覧ください。
- UniDekK is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.

### サンプルカードゲーム

`examples/` の応答はオリジナルの検証用データです。静的な検索応答なので、検索条件による絞り込みは行いません。

## 使い方

アプリの **設定 → カードゲームの追加と管理…**（0.2.0 までは「取得元設定の管理…」）で「カタログを登録」を押し、「マジック：ザ・ギャザリング」の「追加…」を選びます。配布元とカードの取得先を確かめて「追加する」を押すと、検索できるようになります。0.3.0 までは「カタログを登録」が無いので、上の「カタログの URL」を入れて登録します。

サンプルを試すときは、同じ画面のカタログの URL の欄に上の「サンプルの URL」を入れて登録し、「サンプルカードゲーム」の「追加…」を選びます。

## 設定の ID

アプリは、`metadata.json` の `id` だけで設定を見分けます。保存済みのデッキのカードも、この ID を使って設定とつながります。

- 新しい設定を作るときは、最初に UUID を 1 つ生成し、小文字で `id` に書きます（例: PowerShell の `[guid]::NewGuid().ToString()`）。
- `id` を変えると、別の設定として扱われます。保存済みのデッキは元の `id` の設定とつながったままなので、版を上げても同じ `id` を使います。
- ほかの設定やこのサンプルを写して作るときは、必ず新しい UUID に替えます。同じ `id` の設定は、同じ取得元とみなされます。
- 画面に出す名前は `name` に書きます。フォルダの名前は `id` と違っていても構いません。

サンプルの `example-cards`・`example-html`・`example-json` は見本専用の ID です。

設定の作り方は [docs/AUTHORING.md](docs/AUTHORING.md) にあります（UniDekK 0.2.0 以降の「新しい設定を作る」で、ひな形のファイル一式を作れます）。デッキの統計と構築の決まりは [docs/DECK-RULES.md](docs/DECK-RULES.md)、エディタで使う JSON Schema は [schemas/v2/](schemas/v2/) にあります。AI エージェントに作ってもらうときは [docs/AI-GUIDE.md](docs/AI-GUIDE.md) を渡してください。作った設定は、アプリに取り込む前に [tools/validate.mjs](tools/validate.mjs) で検査できます（[使い方](docs/AUTHORING.md#33-アプリの外で検査する)）。自分のカタログは [tools/catalog.mjs](tools/catalog.mjs) で作れます（[使い方](docs/AUTHORING.md#101-カタログを作る道具)）。

## ライセンス

このリポジトリの設定ファイル・サンプル・道具・説明は [MIT ライセンス](LICENSE) です。改変して自分の設定として公開することもできます。そのときは、元の著作権表示とライセンスの文を残してください。`tools/validate.mjs` には、MIT ライセンスの [zod](https://github.com/colinhacks/zod) が入っています。

設定を使って外部の取得元から取得するカード情報・画像・名称などの権利は、それぞれの権利者にあります。このライセンスは、それらの利用を許可するものではありません。
