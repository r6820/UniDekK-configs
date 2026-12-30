# UniDekK-configs

カード検索・デッキ構築アプリ [UniDekK](https://github.com/r6820/UniDekK-app) のプラグインを配布するリポジトリです。プラグインは、カードゲームごとの検索のしかたや構築ルールを書いた 5 つの JSON ファイルで、プログラムは含みません（UniDekK 0.4.9 までの画面では「カードゲームの設定」）。

## カタログ

| ファイル | 内容 |
| --- | --- |
| `sample-catalog.json` | 動作を試すためのサンプル |
| `catalog.json` | プラグインの一覧 |

カタログの URL:

```text
https://raw.githubusercontent.com/r6820/UniDekK-configs/main/catalog.json
```

サンプルの URL:

```text
https://raw.githubusercontent.com/r6820/UniDekK-configs/main/sample-catalog.json
```

- `sources/<プラグインのフォルダ>/versions.json` はプラグインごとのバージョンの一覧です。
- `sources/<プラグインのフォルダ>/<version>/` に 5 つの JSON ファイルを置きます。
- 公開済みのバージョンは内容を変えず、新しいバージョンを追加します。問題のあるバージョンは `versions.json` の `withdrawn` に理由を書いて取り下げます。
- 動作を試すためのサンプルだけは、最新のバージョンだけを残します。番号は使い回しません。

## 収録内容

| カードゲーム | 取得元 | カタログ | 対応する UniDekK |
| --- | --- | --- | --- |
| マジック：ザ・ギャザリング | [Scryfall](https://scryfall.com) の API | `catalog.json` | 0.3.0 以降 |
| サンプルカードゲーム（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.1.0 以降 |
| HTML 方式の見本（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.3.0 以降 |
| JSON 方式の見本（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.3.0 以降 |
| JSON 方式のサンプル：検索式の無い API（架空） | このリポジトリの `examples/` | `sample-catalog.json` | 0.5.0 以降 |

このリポジトリにはプラグインだけがあり、カードの画像やテキストは入っていません。カードの情報は、アプリが取得元から取得します。

### マジック：ザ・ギャザリング

- カードのデータと画像は Scryfall から取得します。Scryfall の公認を受けたものではありません。データと画像の扱いは [Scryfall の API の説明](https://scryfall.com/docs/api)、カードの権利は [Wizards of the Coast のファンコンテンツ・ポリシー](https://company.wizards.com/ja/legal/fancontentpolicy) をご覧ください。
- UniDekK is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.

### サンプルカードゲーム

`examples/` の応答はオリジナルの検証用データです。静的な検索応答なので、検索条件による絞り込みは行いません。

## 使い方

アプリの **設定 → プラグインの追加と管理…**（0.4.9 までは「カードゲームの追加と管理…」）で「UniDekK のカタログを追加」（0.7.2 までは「カタログを追加」、0.4.9 までは「カタログを登録」）を押し、「マジック：ザ・ギャザリング」の「追加…」を選びます。配布元とカードの取得元を確かめて「追加する」を押すと、検索できるようになります。0.3.0 まではこのボタンが無いので、上の「カタログの URL」を入れます。

サンプルを試すときは、同じ画面のカタログの URL の欄に上の「サンプルの URL」を入れて追加し、「サンプルカードゲーム」の「追加…」を選びます。

<a id="設定の-id"></a>

## プラグインの ID

アプリは、`metadata.json` の `id` だけでプラグインを見分けます。保存済みのデッキのカードも、この ID を使ってプラグインとつながります。

- 新しいプラグインを作るときは、最初に UUID を 1 つ生成し、小文字で `id` に書きます（例: PowerShell の `[guid]::NewGuid().ToString()`）。
- `id` を変えると、別のプラグインとして扱われます。保存済みのデッキは元の `id` のプラグインとつながったままなので、バージョンを上げても同じ `id` を使います。
- ほかのプラグインやこのサンプルをコピーして作るときは、必ず新しい UUID に替えます。同じ `id` のものは、同じプラグインとみなされます。
- 画面に出す名前は `name` に書きます。フォルダの名前は `id` と違っていても構いません。

サンプルの `example-cards`・`example-html`・`example-json`・`example-json-params` はサンプル専用の ID です。

プラグインの作り方は [docs/AUTHORING.md](docs/AUTHORING.md) にあります（アプリの「新しいプラグインを作る」で、テンプレートのファイル一式を作れます。0.5.4 からは、先に「設定」メニューの「開発者モード」を入にしてください。0.4.9 までは「新しい設定を作る」）。デッキの統計と構築ルールは [docs/DECK-RULES.md](docs/DECK-RULES.md)、エディタで使う JSON Schema は [schemas/v8/](schemas/v8/)（プラグインの形式 8。UniDekK 0.10.2 以降）・[schemas/v7/](schemas/v7/)（形式 7。0.9.0 以降）・[schemas/v6/](schemas/v6/)（形式 6。0.7.6 以降）・[schemas/v5/](schemas/v5/)（形式 5。0.6.0 以降）・[schemas/v4/](schemas/v4/)（形式 4。0.5.3 以降）・[schemas/v3/](schemas/v3/)（形式 3。0.5.0 以降）・[schemas/v2/](schemas/v2/)（形式 2。0.3.0 以降）にあります。AI エージェントに作ってもらうときは [docs/AI-GUIDE.md](docs/AI-GUIDE.md) を渡してください。作ったプラグインは、アプリに追加する前に [tools/validate.mjs](tools/validate.mjs) で検査できます（[使い方](docs/AUTHORING.md#33-アプリの外で検査する)）。自分のカタログは [tools/catalog.mjs](tools/catalog.mjs) で作れます（[使い方](docs/AUTHORING.md#101-カタログを作る道具)）。

## ライセンス

このリポジトリのプラグイン・サンプル・道具・説明は [MIT ライセンス](LICENSE) です。改変して自分のプラグインとして公開することもできます。そのときは、元の著作権表示とライセンスの文を残してください。`tools/validate.mjs` には、MIT ライセンスの [zod](https://github.com/colinhacks/zod) が入っています。

プラグインを使って外部の取得元から取得するカード情報・画像・名称などの権利は、それぞれの権利者にあります。このライセンスは、それらの利用を許可するものではありません。
