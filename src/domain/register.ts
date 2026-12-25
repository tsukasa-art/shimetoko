import { byId, catalog, cutOffers, CUT, STAMP } from "./catalog";
type Customer = { id: number; items: Readonly<Record<number, number>> };
type Order = { people: Customer[]; active: number; all: boolean; next: number };
export function quote(person: Customer) {
  const { items } = person;
  const selected = catalog.filter((item) => items[item.id]);
  const offer = cutOffers.find(({ category }) =>
    selected.some((item) => item.category === category),
  );
  const rows = selected.map((item) => {
    const quantity = items[item.id];
    const setPrice = item.id === CUT ? offer : undefined;
    return {
      ...item,
      quantity,
      amount: (setPrice?.price ?? item.price) * quantity,
      discount: setPrice?.label ?? "",
    };
  });
  return { id: person.id, rows, sum: rows.reduce((n, r) => n + r.amount, 0) };
}
export type Bill = ReturnType<typeof quote>;
export function summary(order: Order) {
  const bills = order.people.map(quote);
  const active = bills.find((b) => b.id === order.active)!;
  // 個別会計とまとめ会計で同じ支払条件を使う。
  const filled = bills.filter((bill) => isPayable(bill.sum));
  const selected = order.all ? filled : [active];
  const sum = filled.reduce((n, b) => n + b.sum, 0);
  const total = order.all ? sum : active.sum;
  const target = order.all
    ? filled.length + "名まとめて"
    : "お客様 " + active.id;
  return {
    active,
    bills,
    filled,
    selected,
    sum,
    total,
    target,
    all: order.all,
  };
}
export type Summary = ReturnType<typeof summary>;
export function parseCash(raw: string) {
  if (!/^[0-9０-９,，]+$/.test(raw)) return null;
  const value = raw.normalize("NFKC");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) return null;
  const n = Number(value.replaceAll(",", ""));
  return Number.isSafeInteger(n) && n <= 999999999 ? n : null;
}
export function cashPresets(total: number) {
  if (total <= 10000) return [5000, 10000];
  // ちょうどと重ならない次の千円、その次の五千円単位を提示する。
  const first = (Math.floor(total / 1000) + 1) * 1000;
  const second = (Math.floor(first / 5000) + 1) * 5000;
  return [first, second].filter((n) => parseCash(String(n)) !== null);
}

function isPayable(total: number) {
  return Number.isSafeInteger(total) && total > 0;
}

export function checkPayment(raw: string, total: number) {
  const amount = parseCash(raw);
  const short = amount !== null && amount < total;
  const valid = isPayable(total) && !short;
  return { amount, short, accepted: valid ? amount : null };
}

type Sale = { bills: Bill[]; total: number; cash: number; target: string };
type Snapshot = { order: Order; paid?: boolean };
// 編集と会計の境界を同じ順序で保存する。売上履歴は別に保持する。
export const undoLimit = 100;
function remember(undo: Snapshot[], snapshot: Snapshot): Snapshot[] {
  return [...undo.slice(1 - undoLimit), snapshot];
}

export type Register = {
  order: Order;
  undo: Snapshot[];
  sales: Sale[];
  done: boolean;
  revision: number;
  change?: { person: number; item: number; quantity: number };
};
export function initial(): Register {
  return {
    order: {
      people: [
        { id: 1, items: { [CUT]: 1, 6: 1 } },
        { id: 2, items: { 12: 1 } },
      ],
      next: 3,
      active: 1,
      all: false,
    },
    undo: [],
    sales: [],
    done: false,
    revision: 0,
  };
}
export type Action =
  | { type: "item"; id: number; minus?: boolean }
  | { type: "select" | "remove"; id: number }
  | { type: "scope"; all: boolean }
  | { type: "clear" }
  | { type: "add" | "undo" | "next" | "correct" }
  | { type: "cancelSale"; revision: number }
  | { type: "pay"; cash: string; revision: number };
function normalize(order: Order) {
  if (!order.people.length)
    return {
      ...order,
      people: [{ id: order.next, items: {} }],
      active: order.next,
      next: order.next + 1,
      all: false,
    };
  if (!order.all) return order;
  const { filled } = summary(order);
  return filled.length >= 2
    ? order
    : { ...order, all: false, active: filled[0]?.id ?? order.active };
}
export function reduce(state: Register, a: Action): Register {
  const { order, undo, sales, done, revision } = state;
  const { people, active, next } = order;
  const current = people.find((p) => p.id === active)!;
  const leavingReceipt = a.type === "next" || a.type === "correct";
  if (done !== leavingReceipt) return state;
  const edit = (draft: Order, record = true): Register => ({
    ...state,
    order: normalize(draft),
    undo: record ? remember(undo, { order }) : undo,
    revision: revision + 1,
    change: undefined,
  });
  switch (a.type) {
    case "item":
    case "clear": {
      const items = { ...current.items };
      if (a.type === "clear") {
        if (!Object.keys(items).length) return state;
      } else {
        const item = byId.get(a.id);
        if (
          !item ||
          (a.minus && !items[a.id]) ||
          (a.id === STAMP && !Object.keys(items).length)
        )
          return state;
        const n = items[a.id] ?? 0;
        const quantity =
          item.category === "product" ? n + (a.minus ? -1 : 1) : Number(!n);
        if (quantity) items[a.id] = quantity;
        else delete items[a.id];
        if (!Object.keys(items).some((id) => Number(id) !== STAMP))
          delete items[STAMP];
      }
      const updated = people.map((p) =>
        p === current
          ? { id: active, items: a.type === "clear" ? {} : items }
          : p,
      );
      const result = edit({ ...order, people: updated });
      if (a.type === "item")
        result.change = {
          person: active,
          item: a.id,
          quantity: items[a.id] ?? 0,
        };
      return result;
    }
    case "add":
      return edit({
        ...order,
        people: [...people, { id: next, items: {} }],
        active: next,
        all: false,
        next: next + 1,
      });
    case "remove": {
      const idx = people.findIndex((p) => p.id === a.id);
      if (idx < 0) return state;
      const rest = people.filter((p) => p.id !== a.id);
      return edit({
        ...order,
        people: rest,
        active:
          active === a.id
            ? (rest[Math.min(idx, rest.length - 1)]?.id ?? next)
            : active,
      });
    }
    case "select":
      return active === a.id || !people.some((p) => p.id === a.id)
        ? state
        : edit({ ...order, active: a.id }, false);
    case "scope":
      return a.all === order.all
        ? state
        : edit({ ...order, all: a.all }, false);
    case "pay": {
      if (a.revision !== revision) return state;
      const { selected, total, target } = summary(order);
      const { accepted: cash } = checkPayment(a.cash, total);
      if (cash === null) return state;
      return {
        ...state,
        done: true,
        undo: remember(undo, { order, paid: true }),
        sales: [...sales, { bills: selected, total, cash, target }],
      };
    }
    case "next": {
      const paid = new Set(sales.at(-1)!.bills.map((b) => b.id));
      const rest = people.filter((p) => !paid.has(p.id));
      return {
        ...edit(
          { ...order, people: rest, active: rest[0]?.id ?? next, all: false },
          false,
        ),
        done: false,
      };
    }
    case "undo":
    case "cancelSale":
    case "correct": {
      const last = undo.at(-1);
      // 編集の取り消しは売上の境界を越えない。確認後の取消も一度だけ有効。
      if (!last) return state;
      const cancelPayment = a.type === "correct" || a.type === "cancelSale";
      if (cancelPayment !== Boolean(last.paid)) return state;
      if (a.type === "cancelSale" && a.revision !== revision) return state;
      return {
        ...edit(last.order, false),
        done: false,
        undo: undo.slice(0, -1),
        sales: last.paid ? sales.slice(0, -1) : sales,
      };
    }
  }
}
