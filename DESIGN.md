# 行政データツール・スイート デザインシステム

この文書は、toyfer の小さな行政データ系 Web ツール群（GitHub Pages 上の
静的サイト）に共通のデザイン言語を定義する正典（canonical）です。
テーマ CSS の正典はこのリポジトリの `theme/suite.css` です。

## スイート構成

| ツール | リポジトリ | URL | テーマの取り込み方 |
|---|---|---|---|
| 全銀コード検索 | toyfer/zengin-search | https://toyfer.github.io/zengin-search/ | 正典 `theme/suite.css` を直接リンク |
| 郵便番号検索 | toyfer/postal-search | https://toyfer.github.io/postal-search/ | `suite.css` を vendor コピー（+自前 `style.css` は無レイヤー） |
| 住所正規化 | toyfer/abr-address-normalizer | https://toyfer.github.io/abr-address-normalizer/ | 単一HTMLのため、トークンとコンポーネントをインライン展開（後述の対応表で整合）。**適用済み**（abr-address-normalizer PR #1 で suite.css v1.0.1 をインライン展開、テーマキーは `suite-theme` へ移行・旧 `abr-theme` は fallback 読み） |
| 新しいタブ（newtab v2） | toyfer/newtab | https://toyfer.github.io/newtab/ | **部分準拠**：`suite.css` を vendor コピー（本体 byte-identical＋先頭1行の vendoring ヘッダー）しプリミティブ＋base をそのまま使うが、コンポーネント契約はターミナル領域で意図的に乖離（詳細は「newtab v2 の位置づけ」参照。スイート・ナビには含めない） |

方針：ツールは別リポジトリ・別ホストのまま統合しない（モノリス SPA 化しない）。
見た目と操作感だけを揃える。

## 制約（全ツール共通）

- ビルド工程なし、CDN・フレームワーク等のランタイム依存なし（素の HTML/CSS/JS）
  — **newtab v2 は例外**：本人の承認（2026-12-13）により、newtab に限り
  Vite＋TypeScript のビルドを GitHub Actions でのみ行う。この離脱は意識的な
  newtab 限定の決定であり、他のスイートツールには波及しない
  （詳細は「newtab v2 の位置づけ」参照）
- データは各リポジトリに同梱し、検索時に外部 API を呼ばない
- モバイルファースト（タップ対象 44px 以上）、キーボード操作可能（可視フォーカス）
- 長期間メンテナンスなしでも壊れないことを優先

## トークン設計（2層構造）

`theme/suite.css` は2層の CSS カスタムプロパティで構成する。

1. **プリミティブ層**（`--blue-700`, `--gray-300` など）: 生の値。
   **色**のプリミティブはコンポーネントから参照しない。
2. **セマンティック層**（`--color-bg`, `--color-text`, `--color-action` など）:
   役割を表す名前。コンポーネントは色についてはこの層だけを参照する。
   ダークモードはこの層の付け替えだけで実現し、コンポーネント CSS は変更しない。
   （`--radius`, `--shadow`, `--font-base`, `--maxw` のようなレイアウト系
   トークンはテーマ非依存の共有値としてプリミティブ側に置き、直接参照する。
   `--shadow` のみダーク側で付け替える。）

命名は DTCG（Design Tokens Community Group）の kebab-case 命名慣習に寄せるが、
`tokens.json` + Style Dictionary のようなビルドパイプラインは導入しない
（CSS 自体が正典。理由は「OSS 検討」参照）。

カスケード順序はファイル先頭で一度だけ宣言する：
`@layer reset, tokens, base, components, utilities;`
各ツールのページ固有 CSS は**無レイヤー**で書く（無レイヤーはレイヤーより
優先されるため、スイート側との詳細度競争が起きない）。

## ダークモード

- 3状態：ライト／ダーク／自動（OS 追従）。既定は自動。
- `<html data-theme="system|light|dark">` + `color-scheme` プロパティで切替。
- 選択は **スイート共通キー `suite-theme`** で localStorage に保存する。
  全ツールが同一オリジン（toyfer.github.io）配下にあるため、1つのツールでの
  選択が他ツールにも引き継がれる。
- FOUC 防止のため、保存値の適用は `<head>` 内の同期インラインスクリプトで行う。
- テーマ切替スニペット（正典テキスト。各ツールへコピーして使う）：

```html
<script>
(function(){var t='system';try{t=localStorage.getItem('suite-theme')||'system';}catch(e){}
if(['light','dark','system'].indexOf(t)<0)t='system';
document.documentElement.setAttribute('data-theme',t);})();
</script>
```

トグル側（`</body>` 直前）も同じ形のスニペットを使う（実装は zengin-search の
index.html がリファレンス）。

## コンポーネント契約

- **スイートヘッダー** `.suite-header`：左にスイート名、右にテーマ切替
  `.theme-toggle`（ライト／ダーク／自動、`aria-pressed` で状態表示）。
- **スイートナビ** `.suite-nav`：全ツールへのリンク。現在のツールには
  `aria-current="page"` を付ける（必須コンポーネントであり、見た目だけの
  類似で済ませない）。
- **タブ** `.tabs` / `.tab`：セグメント型。アクティブは `.active` または
  `[aria-selected="true"]` のどちらでも同じ見た目になる。
- **フォーム** `.field`：ラベル＋入力（最小高さ 48px、文字サイズ 16px 以上）
  ＋ `.hint`。
- **ボタン** `.btn` / `.btn-primary`（最小高さ 48px）、小ボタン
  `.btn-chip`（全銀の `button.copy` / `button.list` も同格）：
  見た目が小さくても `::after` でタップ領域を縦 44px 以上に拡張する。
- **結果テーブル**：`th` は `--color-surface-2` 背景、コード類は `.code`
  （`font-variant-numeric: tabular-nums` で桁を揃える）、カナは `.kana` で補助表示。
- **コピー反馈**：第一はボタン自身のラベル反転（「コピーしました」）＋
  polite な live region への通知。トースト（`.toast`, `role="status"`）は
  非必須情報専用の補助としてのみ使う（全銀は既存実装の都合でトースト主体だが、
  `role="status"` を付け live region として announce される）。
- **フッター** `.suite-footer`：出典に加え、**2つの日付**を表示するのが原則。
  「データ時点」（出典データの as-of）と「このページのデータ更新」
  （同梱データの生成・取得日）。加えて収録件数。自動更新の間隔次第で
  2つの日付は routine にずれるため、1つだけの表示は誤解を招く。
  （全銀は同梱メタデータが更新日のみのため、現状は「データ更新日＋件数」の
  1日付表示で代替している。郵便番号検索は2日付を完全実装。提案ログ #9 参照。）
- **フォーカス**：デジタル庁デザインシステム（DADS）の値を採用。
  `:focus-visible` に濃色アウトライン 3px + 黄色リング（`--color-focus-ring`）
  の二重表示とし、白・青・ダークのどの面でも視認できるようにする。

## 検索インタラクション規約（3ツール共通の振る舞い）

- 入力欄と結果は `aria-controls` で関連付け、件数は polite な live region で
  デバウンスして通知する（キー入力ごとの通知はしない）。
- **0件のときだけ assertive** に通知する。
- 空クエリで「見つかりません」を出さない。データ読み込みエラー時は
  入力したクエリを保持し、再試行できるようにする。
- 郵便番号検索はこの規約を完全実装する。全銀は既存 `app.js` を変更しない
  範囲で部分対応（`#status` への `aria-live="polite"` 付与まで）とし、
  assertive 通知は今後の課題として記録する。

## タイポグラフィ

- フォントはダウンロードしない（no-CDN 制約）。システムスタック +
  `"Noto Sans JP"` をトークン化（`--font-base`）。
- 本文 16px / 行間 1.7 を基準（DADS・Geolonia の双方が 1.7 を採用）。
- コード類（金融機関コード4桁・支店コード3桁・郵便番号7桁）は
  `tabular-nums` で桁揃えする。

## テーマの配布（vendoring）ルール

- 正典は `zengin-search/theme/suite.css` の1ファイルのみ。
- 他リポジトリは**コピーを同梱**する。コピーは正典とバイト単位で同一の
  本体に、先頭1行だけ vendor ヘッダーを付けたもの：

  ```
  /* VENDORED COPY — canonical: toyfer/zengin-search theme/suite.css vX.Y.Z — do not edit here; ... */
  ```

- 反映とドリフト検出は `scripts/sync-theme.py` が担う：

  ```sh
  python3 scripts/sync-theme.py write ../postal-search/suite.css   # 正典をコピーへ反映
  python3 scripts/sync-theme.py check ../postal-search/suite.css   # ヘッダーを除いて比較
  ```

- git submodule は採用しない（Web のみのリポジトリでの submodule 運用が
  混乱と陳腐化を招いた事例が複数報告されている。証拠は提案層レポート参照）。
- 住所正規化は単一HTML制約のためコピーではなくインライン展開とする。
  その際のトークン対応表（ABR 既存名 → スイート名）：

  | ABR 既存 | スイート（セマンティック） | 備考 |
  |---|---|---|
  | `--bg` | `--color-bg` | |
  | `--surface` | `--color-surface` | |
  | `--text` | `--color-text` | |
  | `--muted` | `--color-text-muted` | |
  | `--border` / `--border-strong` | `--color-border` / `--color-border-strong` | |
  | `--th-bg`, `--pre-bg` | `--color-surface-2` | |
  | `--btn-primary-bg` | `--color-action` | #1a56db で一致 |
  | `--btn-primary-hover` | `--color-action-hover` | |
  | `--chip-bg` 系 | （ボタン系トークンへ統合） | |
  | `--focus` | `--color-focus` + `--color-focus-ring` | DADS 式二重リングへ |
  | `--error` / `--ok` | `--color-error` / `--color-ok` | |
  | `abr-theme` (localStorage) | `suite-theme` | 移行時は旧キーの fallback 読みを入れる |

## 住所正規化の既知の divergence（意図的に残すもの）

- 単一HTML・インライン CSS（ファイル構成の制約を優先）。
- タブは下線型（セグメント型がスイート標準だが、状態の見た目はトークンで一致）。
- コピー反馈はボタンラベル反転のみ（トーストなし）— 規約の第一手段と一致。
- 正規化エンジン（@geolonia/normalize-japanese-addresses）を CDN から
  読み込む（既存挙動の維持を優先。スイートの no-CDN 制約に対する例外として
  明記する）。

## newtab v2 の位置づけ（部分準拠）

newtab v2 はターミナル風ダッシュボード＋ツールボックスであり、GitHub Pages
のみで配信する完全クライアントサイドのアプリである（外部 fetch はキーレスの
Open-Meteo 天気のみ）。v2 の設計正本は toyfer/newtab 側の DESIGN.md であり、
ここではスイートとの関係を中心に実態を記録する。

- **ビルド**：Vite＋TypeScript で組み、ビルドと GitHub Pages へのデプロイは
  GitHub Actions のみが行う。これはスイートの「ビルドなし」制約からの
  意識的な離脱であり、本人の承認（2026-12-13）に基づく **newtab 限定**の
  決定である。他のスイートツールには波及しない。
- **初期データ**：シードリンクは入れない。初回起動はリンク0件の空状態から
  始まり、追加・インポートへの導線を表示する。bang 定義（8件）はリンクでは
  なく検索／コマンドの基盤として残る。
- **操作と描画**：入力はコマンドラインに一本化し、ウィジェット／パネルは
  表示専用とする。各ウィジェットはモダンなアクリルウィンドウ（半透明・
  backdrop blur）の中に置かれた tmux 風ペインとして描画し、tmux 風
  ステータスバーを備える。リンクは表示側の振る舞いとしてクリック可能である。
- **保存**：localStorage（テーマ＝スイート共通キー `suite-theme`、表示設定、
  レイアウト）と Dexie／IndexedDB（ブックマーク、ウィジェット／コマンド設定、
  ファイルを Blob のまま、履歴、ユーザーコマンド）に分担する。IndexedDB は
  スキーマ版管理と移行を持ち、バックアップは JSON＋ZIP（ファイル実体を含む）
  で、インポートは「検証 → 現在データの自動退避 → 置換／マージの選択 →
  適用」の手順を固定する。
- **出荷済みフェーズ**：P1 ダッシュボード（時計／天気／リンク）、
  P2 ターミナル（パーサー、フォールバック連鎖
  コマンド→bang→URL→リンク絞り込み→既定検索、ゴースト補完、履歴）、
  P3 ツールボックス（calc／date／encode／hash／json／xml／csv／regex／
  text／diff の10コマンド）、P4 ファイルワークスペース（Blob 保存、
  ファイル引数、ZIP 完全バックアップ、保存しない一時読み込み）、
  P5 QuickJS ユーザーコマンド（quickjs-emscripten を Web Worker 内で実行、
  ホスト API は args／print／panel のみ、エディタは軽量な textarea 実装で
  Monaco は使わない）。

### スイートとの関係 — 共有と乖離

- **共有するもの**：プリミティブと2層トークンアーキテクチャはスイートと
  共有する。正典 `suite.css` を vendoring ルールどおり取り込み
  （本体は byte-identical＋冒頭に1行の vendoring ヘッダー）、プリミティブ層と
  base をそのまま使う。その上に v2 固有の terminal semantic layer
  （`terminal.css`）を重ねる。
- **乖離するもの**：スイートのコンポーネント契約（44px ターゲット、DADS の
  二重フォーカスリング、行間 1.7、12px／8px の角丸と影）は、ターミナル領域
  では密度優先のため意図的に乖離する。一方、フォーム／設定画面の領域は
  スイート契約に寄せ、フォーカスの可視性自体は落とさない。
- したがって newtab v2 のスイート準拠は **部分準拠** であり、全面準拠とは
  書かない。スイート・ナビには従来どおり含めないが、テーマは共有キー
  `suite-theme` に統一したため、テーマ選択がスイート全体に伝わる関係は
  v2 側から回復している。

## OSS 検討（採用／不採用と理由）

### データ・パイプライン
- **日本郵便 KEN_ALL（公式・UTF-8版）** — 採用。郵便番号検索の一次ソース。
  月次更新。利用条件は出典明記で足りる範囲（README に明記）。
- **jpzip**（KEN_ALL を静的 JSON 分割 + GitHub Actions 月次更新で配信する OSS）
  — 設計アイデアを採用（静的 JSON 分割配信・Actions 自動更新という構成は
  本スイートと同じ結論に独立に到達している）。ただしデータ自体の外部ホスティング
  依存は採用しない（自リポジトリに公式ソースから同梱する方針のため）。
- **japan-postal-code**（npm, MIT）— 不採用。CDN/JSONP 前提のランタイム
  ライブラリで、no-CDN・データ同梱の方針と合わない。更新も 2023 年で停滞。
- **zipcloud 等の外部 API** — 不採用。検索時の外部 API 呼び出しはスイート制約に反する。
- **Geolonia japanese-addresses 系データ** — 郵便番号用途には不採用
  （町字データであり郵便番号の一次ソースではない）。住所正規化側では
  既存の @geolonia/normalize-japanese-addresses（MIT）を継続使用。
- **デジタル庁 abr-geocoder** — 不採用（サーバ／CLI 型ジオコーダであり、
  静的サイトに組み込めない。データの正しさは ABR 経由で既に享受している）。

### デザインシステム
- **デジタル庁デザインシステム（DADS）** — 値の一部を採用（フォーカス表現、
  コントロールの最小サイズ、本文 16px/1.7 の考え方）。コンポーネント丸ごとの
  採用はしない（ビルド前提の設計のため）。
- **digital-go-jp/design-tokens（Style Dictionary パイプライン）** — 不採用。
  Node.js + Tokens Studio 等のビルドチェーンは4つの静的ページには過剰。
  代わりに DTCG の**命名慣習だけ**を CSS ネイティブで取り入れる。
- **USWDS の2層トークンアーキテクチャ** — 採用（プリミティブ→セマンティックの
  分離と、ダークモード＝セマンティック層の付け替えという考え方）。
- **Geolonia design tokens** — 参考として採用寄り（CSS を正典とする運用と、
  アクション色が #1E4FB8 系で ABR の #1a56db に近いことの傍証）。
- **IT-Tools 型のモノリス SPA** — 不採用（アーキテクチャは反モデル）。
  ただし「ランチャー＋横断ナビ＋ディープリンク」という UX の習慣だけ借りる。
  郵便番号検索は `?q=` ディープリンクに対応する。

## 提案層（possibility scout）の提案と採否

証拠 grading は scout レポートに基づく（Strong / Moderate）。

| # | 提案 | grading | 採否 |
|---|---|---|---|
| 1 | vendor コピーに provenance ヘッダー＋ドリフト検出スクリプト | Strong | **採用**（sync-theme.py） |
| 2 | 2層トークン＋DTCG 風命名、CSS を正典とし JSON パイプラインは入れない | Strong | **採用** |
| 3 | `@layer` でカスケード順序を一度だけ宣言、ページ固有 CSS は無レイヤー | Moderate | **採用** |
| 4 | color-scheme＋head 同期スクリプト＋スイート共通 localStorage キー | Strong | **採用**（キー名 `suite-theme`） |
| 5 | DADS のフォーカス（黒アウトライン＋黄リング）と 44px ヒット領域 | Strong | **採用**（チップは `::after` で縦拡張） |
| 6 | 日本語タイポグラフィ：Noto Sans JP スタック（DL なし）、1.7 行間、tabular-nums | Strong/Moderate | **採用** |
| 7 | instant-search の live-region 規約（件数は polite、0件のみ assertive、エラー時クエリ保持） | Moderate–Strong | **採用**（郵便は完全実装、全銀は部分対応を明記） |
| 8 | コピー反馈はボタン内反転を第一に、トーストは格下げ | Moderate | **採用**（郵便はボタン反転、全銀はトースト＋role=status） |
| 9 | フッターに2つの日付（データ時点／自ページの更新）＋件数 | Moderate | **採用**（郵便は完全実装、全銀は更新日＋件数の1日付表示で代替。なお全銀の表示ラベルは「データ時点：」のままで、実値は更新日という既存実装の不整合が残る） |
| 10 | 横断ナビは必須コンポーネント＋`aria-current`、`?q=` ディープリンク | Moderate | **採用**（`?q=` は郵便で実装、全銀は今後の課題） |

不採用として記録：git submodule による共有、トークンの npm パッケージ化、
DADS/USWDS/GOV.UK コンポーネントの丸ごと採用、IT-Tools 型モノリス化。
いずれも「ビルドなし・依存なし」というスイート制約と衝突するため。
