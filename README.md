# unidekk-configs

unidekk の取得元設定の外部配布を検証するためのリポジトリです。

## カタログ

```text
https://raw.githubusercontent.com/r6820/unidekk-configs/main/catalog.json
```

- `catalog.json` は取得元設定の一覧です。
- `sources/<id>/versions.json` は取得元ごとの版一覧です。
- `sources/<id>/<version>/` に5つの設定 JSON を配置します。
- 公開済みの版は内容を変更せず、新しい版を追加します。

現在は **架空のサンプル設定のみ** を収録しています。`examples/` の応答もオリジナルの検証用データです。静的な検索応答なので、検索条件による絞り込みは行いません。実際のカードゲームの設定・画像・テキストは収録していません。

設定や配布形式は開発中です。アプリ本体の外部設定読み込みは今後実装します。
