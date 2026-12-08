# 金融機関コード検索（全銀コード）

金融機関コード・支店コードをブラウザだけで検索できる静的サイトです。
GitHub Pages で公開しています： https://toyfer.github.io/zengin-search/

## 機能

- **正引き**：金融機関名・支店名からコードを検索（部分一致）
- **逆引き**：金融機関コード4桁、または金融機関コード＋支店コードの7桁から名称を検索
- 表記揺れ吸収：全角／半角、漢字・カナ・ひらがな・ローマ字を正規化して検索
  （全銀カナの「ジユ」式の大書き表記にも対応）
- 金融機関ごとの支店一覧表示
- 金融機関コード／支店コード／両コードのワンクリックコピー
- 結果には金融機関名・金融機関コード・支店名・支店コード・支店名カナを表示

## データ

- 出典：[zengin-code/source-data](https://github.com/zengin-code/source-data)
  （全国銀行協会の公表データに基づくコミュニティ整備データ）
- データはこのリポジトリに同梱（vendor）しており、検索時に外部APIは呼びません。
- 収録範囲は `banks.json` に載る金融機関（1,146件）とその支店（28,942件、
  2026年12月7日時点）。source-data には `banks.json` に無い旧金融機関の
  支店ファイルも含まれますが、それらは対象外としています。

## データ読み込み設計

初回表示を速くするため、段階的に読み込みます。

| ファイル | サイズ目安 | 読み込みタイミング |
|---|---|---|
| `data/banks.json` | 約200KB | ページ表示時（金融機関検索はこれだけで完結） |
| `data/branches-index.json` | 約2MB | 支店名で横断検索するときに遅延ロード（全支店の統合インデックス） |
| `data/branches/<金融機関コード>.json` | 数KB〜 | 支店一覧・逆引きの支店照合時に金融機関単位で取得 |

`branches-index.json` は `scripts/build-index.py` が生成します（手で編集しない）。

## データの自動更新

GitHub Actions（`.github/workflows/update-data.yml`）が **毎週月曜 12:17（JST）**
に source-data の最新版を取り込み、データに差分がある場合のみ
`data: auto-update from zengin-code/source-data (YYYY-MM-DD)` という
コミットを push します（GitHub Pages は自動で再デプロイされます）。
Actions 画面から手動実行（workflow_dispatch）もできます。

手元で手動更新する場合も同じスクリプトを使います：

```sh
python3 scripts/update-data.py   # 取得→同梱→インデックス再生成
git add data/ && git commit -m "data: update" && git push
```

## 技術構成

ビルド不要の静的 HTML/CSS/JavaScript のみ（CDN・外部フォントなし）。
長期間メンテナンスなしでも動き続けることを優先しています。

## デザイン（スイート共通テーマ）

本サイトは「行政データツール・スイート」の1つで、郵便番号検索・
住所正規化とデザインを共通化しています。共通テーマ CSS の**正典**は
このリポジトリの `theme/suite.css`、設計の正典は `DESIGN.md` です。
他リポジトリはこのファイルの vendor コピーを同梱します（コピー先頭の
`VENDORED COPY` ヘッダーが目印）。テーマを直すときは正典だけを編集し、
`scripts/sync-theme.py` でコピーへ反映してください：

```sh
python3 scripts/sync-theme.py write ../postal-search/suite.css
python3 scripts/sync-theme.py check ../postal-search/suite.css
```

本サイトは非公式ツールです。正式なコードは各金融機関または
全国銀行協会でご確認ください。
