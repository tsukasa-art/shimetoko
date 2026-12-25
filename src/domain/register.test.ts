import { describe, it, expect } from "vitest";
import {
  cashPresets,
  initial,
  undoLimit,
  parseCash,
  quote,
  reduce,
  summary,
  type Action,
} from "./register";
import { products, search, CUT, STAMP } from "./catalog";

const act = (...steps: Action[]) => steps.reduce(reduce, initial());
const pay = { type: "pay", cash: "10000", revision: 0 } as const;
describe("お客様ごとの明細", () => {
  it("パーマ、カラー、通常料金の順にカット料金が戻る", () => {
    const bill = (items: Record<number, number>) =>
      quote({ id: 1, items: { [CUT]: 1, ...items } });
    expect(bill({ 6: 1, 9: 1 }).rows[0].amount).toBe(0);
    expect(bill({ 6: 1 }).sum).toBe(9400);
    expect(bill({}).sum).toBe(4800);
  });
  it("他の人のカラーはカットを割り引かない", () => {
    const state = act(
      { type: "item", id: 6 },
      { type: "select", id: 2 },
      { type: "item", id: 6 },
      { type: "scope", all: true },
    );
    expect(summary(state.order).total).toBe(12400);
  });
  it("値引きだけの注文は残さない", () => {
    const state = act({ type: "clear" }, { type: "item", id: STAMP });
    expect(summary(state.order).active.rows).toHaveLength(0);
    const one = act(
      { type: "select", id: 2 },
      { type: "item", id: STAMP },
      { type: "item", id: 12, minus: true },
    );
    expect(summary(one.order).total).toBe(0);
  });
  it("削除と復元で明細と顧客番号を保つ", () => {
    expect(act({ type: "remove", id: 1 }, { type: "undo" }).order).toEqual(
      initial().order,
    );
    expect(
      act({ type: "remove", id: 1 }, { type: "remove", id: 2 }).order.active,
    ).toBe(3);
  });
  it("合算を一人分クリアして元に戻せる", () => {
    const state = act({ type: "scope", all: true }, { type: "clear" });
    expect(summary(state.order)).toMatchObject({ total: 1000, all: false });
    expect(summary(reduce(state, { type: "undo" }).order)).toMatchObject({
      total: 10400,
      all: true,
    });
  });
});
describe("会計の確定と復元", () => {
  it("1万円までは固定額、それ以上は重複しない預かり候補を出す", () => {
    expect(cashPresets(9400)).toEqual([5000, 10000]);
    expect(cashPresets(10000)).toEqual([5000, 10000]);
    expect(cashPresets(10400)).toEqual([11000, 15000]);
    expect(cashPresets(14000)).toEqual([15000, 20000]);
    expect(cashPresets(15700)).toEqual([16000, 20000]);
    expect(cashPresets(999999999)).toEqual([]);
  });
  it("預かり金は整数円、全角と3桁区切りを許す", () => {
    expect(parseCash("１０，０００")).toBe(10000);
    for (const v of ["", "-1", "3.2", "10,00", "1e4", "1000000000"])
      expect(parseCash(v)).toBeNull();
  });
  it("不足額、古い明細、二重確定を拒否", () => {
    expect(act({ ...pay, cash: "9399" }).sales).toHaveLength(0);
    expect(act({ type: "select", id: 2 }, pay).sales).toHaveLength(0);
    const paid = act(pay, pay);
    expect(paid.sales).toHaveLength(1);
    expect(paid.sales[0]).toMatchObject({ cash: 10000, total: 9400 });
    expect(reduce(paid, { type: "clear" })).toBe(paid);
  });
  it("会計直後の修正と次客からの取消は同じ注文に戻る", () => {
    for (const state of [
      act(pay, { type: "correct" }),
      act(pay, { type: "next" }, { type: "cancelSale", revision: 1 }),
    ]) {
      expect(state.order).toEqual(initial().order);
      expect(state.sales).toEqual([]);
      expect(state.done).toBe(false);
    }
  });
  it("確定した人だけ外し、合算履歴には内訳を保持", () => {
    expect(act(pay, { type: "next" }).order.people.map((p) => p.id)).toEqual([
      2,
    ]);
    const state = act(
      { type: "scope", all: true },
      { ...pay, revision: 1, cash: "11000" },
      { type: "next" },
    );
    expect(state.order.people).toEqual([{ id: 3, items: {} }]);
    expect(state.sales[0].bills.map((b) => b.sum)).toEqual([9400, 1000]);
  });
});
it("デモ商品40件のJANは一意で表記揺れでも検索できる", () => {
  expect(new Set(products.map((p) => p.jan)).size).toBe(40);
  expect(search("２００００００００００１５")).toEqual([products[0]]);
  expect(search("すむーす しゃんぷー")[0].id).toBe(17);
});

describe("入力のやり直しと売上の取消", () => {
  it("通常の元に戻す操作は確定済みの売上を消さない", () => {
    const next = act(pay, { type: "next" });
    const edited = reduce(next, { type: "item", id: 12 });
    const restored = reduce(edited, { type: "undo" });
    expect(restored.order).toEqual(next.order);
    expect(reduce(restored, { type: "undo" })).toBe(restored);
    expect(restored.sales).toHaveLength(1);
  });
  it("一度の取消で複数件の売上を消さない", () => {
    const next = act(pay, { type: "next" });
    const paid = reduce(next, { ...pay, revision: next.revision });
    const after = reduce(paid, { type: "next" });
    const cancel = { type: "cancelSale", revision: after.revision } as const;
    const restored = reduce(after, cancel);
    expect(restored.order).toEqual(next.order);
    expect(restored.sales).toEqual(next.sales);
    expect(reduce(restored, cancel)).toBe(restored);
  });
  it("まとめ会計を取り消すと空の顧客を含めて復元する", () => {
    const group = act({ type: "add" }, { type: "select", id: 1 },
      { type: "scope", all: true });
    const payment = { ...pay, cash: "11000", revision: group.revision };
    const paid = reduce(group, payment);
    const next = reduce(paid, { type: "next" });
    expect(next.order.people).toEqual([{ id: 3, items: {} }]);
    const restored = reduce(next, { type: "cancelSale", revision: next.revision });
    expect(restored.order).toEqual(group.order);
    expect(restored.sales).toEqual([]);
    expect(reduce(restored, payment)).toBe(restored);
  });
  it("同額に戻しても変更前の確定操作は受け付けない", () => {
    const restored = act({ type: "clear" }, { type: "undo" });
    expect(reduce(restored, pay)).toBe(restored);
  });
  it("丸数字や上付き数字を金額として扱わない", () => {
    for (const raw of ["①0000", "10⁰00"]) {
      expect(parseCash(raw)).toBeNull();
      expect(act({ ...pay, cash: raw }).sales).toEqual([]);
    }
  });
});

describe("履歴の上限", () => {
  it("上限を超えた編集を戻しても、確定済みの売上を変更しない", () => {
    let state = act(pay, { type: "next" });
    for (let i = 0; i < undoLimit + 2; i++)
      state = reduce(state, { type: "item", id: 12 });
    expect(state.undo).toHaveLength(undoLimit);
    for (let i = 0; i < undoLimit; i++)
      state = reduce(state, { type: "undo" });
    expect(summary(state.order).total).toBe(3000);
    expect(state.sales).toHaveLength(1);
    expect(reduce(state, { type: "undo" })).toBe(state);
  });
  it("履歴が満杯でも直近の会計を修正できる", () => {
    let state = initial();
    for (let i = 0; i < undoLimit; i++)
      state = reduce(state, { type: "item", id: 1 });
    const done = reduce(state, { ...pay, revision: state.revision });
    expect(done.undo).toHaveLength(undoLimit);
    const restored = reduce(done, { type: "correct" });
    expect(restored.sales).toHaveLength(0);
    expect(restored.order).toEqual(state.order);
  });
});
