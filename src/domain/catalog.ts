export type Category = "haircut" | "color" | "perm" | "option" | "product";
export type Item = {
  id: number;
  name: string;
  price: number;
  category: Category;
  jan?: string;
  featured?: boolean;
};
export const CUT = 0,
  STAMP = 11;
// 通常カットだけに適用。両方を選んだ場合は先頭のセット料金を優先する。
export const cutOffers = [
  { category: "perm", label: "パーマ", price: 0 },
  { category: "color", label: "カラー", price: 2800 },
] as const satisfies readonly { category: Category; label: string; price: number }[];

const services: Item[] = [
  { id: CUT, name: "カット", price: 4800, category: "haircut", featured: true },
  { id: 1, name: "幼児カット", price: 1800, category: "haircut" },
  { id: 2, name: "小・中学生カット", price: 2400, category: "haircut" },
  { id: 3, name: "高校生カット", price: 3200, category: "haircut" },
  { id: 4, name: "シャンプーカット", price: 5900, category: "haircut" },
  { id: 5, name: "前髪カット", price: 1000, category: "haircut" },
  {
    id: 6,
    name: "おしゃれ染め",
    price: 6600,
    category: "color",
    featured: true,
  },
  {
    id: 7,
    name: "白髪染め (リタッチ)",
    price: 4900,
    category: "color",
    featured: true,
  },
  { id: 8, name: "白髪染め (全体染め)", price: 6200, category: "color" },
  {
    id: 9,
    name: "ナチュラルパーマ",
    price: 8200,
    category: "perm",
    featured: true,
  },
  { id: 10, name: "縮毛矯正", price: 13500, category: "perm" },
  {
    id: STAMP,
    name: "スタンプ割",
    price: -300,
    category: "option",
    featured: true,
  },
];
function product(id: number, name: string, price: number): Item {
  const digits = String(200000000001 + id - 12);
  const sum = Array.from(digits).reduce(
    (sum, d, i) => sum + Number(d) * (i % 2 ? 3 : 1),
    0,
  );
  return {
    id,
    name,
    price,
    category: "product",
    jan: digits + String((10 - (sum % 10)) % 10),
  };
}
const variants = [
  "モイスト",
  "スムース",
  "リペア",
  "カラーケア",
  "ボリューム",
  "スカルプ",
];
const series: [number, string, number][] = [
  [16, "シャンプー", 1800],
  [22, "トリートメント", 2200],
  [28, "ヘアオイル", 2600],
  [34, "ヘアミルク", 1900],
  [40, "ヘアミスト", 1600],
  [46, "ヘアマスク", 2400],
];
export const products = [
  product(12, "シャンプー", 1000),
  product(13, "トリートメント", 3300),
  product(14, "ヘアブラシ", 5900),
  product(15, "クリーム", 11000),
  ...series.flatMap(([id, name, price]) =>
    variants.map((v, i) => product(id + i, v + " " + name, price + i * 100)),
  ),
];
export const catalog = [...services, ...products];
export const byId = new Map(catalog.map((item) => [item.id, item]));
const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96))
    .replace(/[\s-]/g, "");
export function search(query: string) {
  const key = normalize(query);
  return products.filter(
    (p) => p.jan?.includes(key) || normalize(p.name).includes(key),
  );
}
