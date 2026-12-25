# しめとこ。の開発資料

[デモの起動方法](../README.md) · [現行版の実装と検証](development.md) · [会計ロジックのテスト](../src/domain/register.test.ts)

## 操作をどう決めたか

[お客様ごとの明細と支払いを分けた理由](pocket/review.md) には、まとめ会計で一人分だけ修正する操作と、そのときに起きた取り違えを記録しています。[文字を拡大したときの金額表示](pocket/article/draft.md) は、折り返しを検証した記事の草稿です。

## 試作の記録

[設計案の比較](design-system.md) と [初期の設計提案](architecture.md) は開発の経緯を残す資料です。永続保存など、現行デモに採用していない案も含みます。次の試作は開発時の HTML で、公開デモのビルドには入りません。

| 試作 | 検討したこと |
| --- | --- |
| [01 会計欄の見本](ui/index.html) | 支払額と操作の並べ方 |
| [02 窓辺のレジ](counter/index.html) | 写真と操作領域の配分 |
| [03 窓辺の伝票](atelier/index.html) | 伝票を中心にした画面構成 |
| [04 サロンのメニューブック](folio/index.html) | 複数人の切り替えと商品検索 |
| [05 手元のレジ](pocket/index.html) | 片手操作と文字拡大への対応 |

旧公開版の再現手順は [legacy](../legacy/README.md) にあります。
