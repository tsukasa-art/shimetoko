import { useRef, useState } from "react";
import { catalog, search, STAMP } from "../domain/catalog";
import type { Summary, Register } from "../domain/register";
import { useDialog } from "./Dialog";
import { Clear, Scan, yen } from "./shared";
import { Reader } from "./Reader";

const categories = {
  popular: "定番",
  haircut: "カット",
  color: "カラー",
  perm: "パーマ",
  product: "商品",
};
type Group = keyof typeof categories;
const pageSize = 8;
type Props = {
  book: React.RefObject<HTMLDivElement | null>;
  chosen: React.RefObject<HTMLDivElement | null>;
  summary: Summary;
  change: Register["change"];
  mobile: boolean;
  clear: () => void;
  select: (id: number) => void;
  undo: React.ReactNode;
  edit: (id: number, minus: boolean, source: "menu" | "selection") => void;
};
function jump(button: HTMLButtonElement | null) {
  button?.focus({ preventScroll: true });
  button?.scrollIntoView({ block: "start" });
}
export function Menu(props: Props) {
  const {
    summary: { active },
    mobile,
    edit,
    undo,
  } = props;
  const categoryButton = useRef<HTMLButtonElement>(null);
  const returnButton = useRef<HTMLButtonElement>(null);
  const reader = useDialog();
  const [group, setGroup] = useState<Group>("popular");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const list = useRef<HTMLDivElement>(null);
  const matches = search(query);
  const lines = new Map(active.rows.map((r) => [r.id, r]));
  const visible =
    group === "product"
      ? matches.slice(0, limit)
      : catalog.filter((i) =>
          group === "popular"
            ? i.featured || lines.has(i.id)
            : i.category === group,
        );
  function filter(value: string) {
    setQuery(value);
    setLimit(pageSize);
    if (list.current) list.current.scrollTop = 0;
  }
  return (
    <div className="book" ref={props.book}>
      <h2 id="services" className="sr">
        施術と商品
      </h2>
      <button
        className="jump"
        id="to-selection"
        onClick={() => jump(returnButton.current)}
      >
        明細へ ↓
      </button>
      <nav aria-label="メニューの絞り込み">
        {(Object.keys(categories) as Group[]).map((key) => (
          <button
            key={key}
            ref={group === key ? categoryButton : undefined}
            aria-pressed={group === key}
            onClick={() => {
              if (group !== key) {
                setGroup(key);
                filter("");
              }
            }}
          >
            {categories[key]}
          </button>
        ))}
      </nav>
      <div id="finder" hidden={group !== "product"}>
        <div className="find-row">
          <input
            id="query"
            type="search"
            enterKeyHint="search"
            placeholder="商品名・JANコード"
            aria-label="商品名・JANコード"
            autoComplete="off"
            value={query}
            onChange={(e) => filter(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
          />
          <button
            id="scan"
            aria-haspopup="dialog"
            onClick={(e) => reader.show(e.currentTarget)}
          >
            <Scan />
            読取
          </button>
        </div>
        <div id="results" role="status">
          {matches.length
            ? matches.length +
              "件中 " +
              Math.min(limit, matches.length) +
              "件を表示"
            : "見つかりません。商品名か番号を確認してください。"}
        </div>
      </div>
      <Reader
        dialog={reader}
        person={active.id}
        insert={(item) => {
          filter(item.name);
          edit(item.id, false, "menu");
        }}
      />
      <div id="catalog" ref={list} role="region" aria-label="施術と商品の一覧">
        <div id="menu">
          {visible.map(({ id, name, price, category }) => {
            const line = lines.get(id),
              n = line?.quantity ?? 0;
            const add = () => edit(id, false, "menu");
            return category === "product" ? (
              <div
                key={id}
                className={"choice product-row" + (n ? " chosen" : "")}
              >
                <button
                  data-id={id}
                  onClick={add}
                  aria-label={
                    name + "を追加、現在" + n + "点、単価" + price + "円"
                  }
                >
                  <span className="name">{name}</span>
                  <span className="price">{yen(price)}</span>
                  <span className="units" aria-hidden="true">
                    {n}
                  </span>
                  <span className="mark" aria-hidden="true">
                    ＋
                  </span>
                </button>
                <button
                  className="minus"
                  data-id={id}
                  disabled={!n}
                  aria-label={name + "を1点減らす"}
                  onClick={() => edit(id, true, "menu")}
                >
                  −
                </button>
              </div>
            ) : (
              <div key={id} className={"choice" + (n ? " chosen" : "")}>
                <button
                  data-id={id}
                  aria-pressed={!!n}
                  disabled={id === STAMP && !active.rows.length}
                  onClick={add}
                >
                  <span className="mark" aria-hidden="true">
                    {n ? "✓" : "＋"}
                  </span>
                  <span className="name">
                    {name}
                    {line?.discount && <span className="why">セット割引</span>}
                  </span>
                  <span className="price">{yen(line?.amount ?? price)}</span>
                </button>
              </div>
            );
          })}
        </div>
        <button
          id="more"
          hidden={group !== "product" || matches.length <= limit}
          onClick={() => setLimit(limit + pageSize)}
        >
          さらに表示
        </button>
      </div>
      {mobile && <Selection {...props} returnButton={returnButton} back={() => jump(categoryButton.current)} />}
      <div className="tools">
        <p className="note" id="note">
          {group === "product"
            ? "＋で追加、−で1点減らせます。"
            : "選んだ施術はもう一度押すと外せます。"}
        </p>
        {!mobile && undo}
      </div>
    </div>
  );
}
function Selection({
  chosen, returnButton, back,
  summary: { active, selected, all },
  edit,
  select,
  clear,
  undo,
  change,
}: Props & { returnButton: React.RefObject<HTMLButtonElement | null>; back: () => void }) {
  const clearButton = <Clear mobile bill={active} clear={clear} />;
  return (
    <section id="selection" aria-label="選択中の明細">
      <button
        className="jump"
        id="to-menu"
        ref={returnButton}
        onClick={back}
      >
        メニューへ ↑
      </button>
      <div className="between">
        <h2 id="who">
          {all ? "お客様別の明細" : "明細 " + active.rows.length + "件"}
        </h2>
        {!all && clearButton}
        {undo}
      </div>
      <div id="chosen" ref={chosen} role="region" aria-label="入力済みの施術と商品">
        {all ? (
          selected.map((b) => (
            <div className="picked" key={b.id}>
              <button
                data-target={b.id}
                disabled={b === active}
                onClick={() => select(b.id)}
              >
                お客様 {b.id} {b === active ? "編集中" : "を修正"}
                {change?.person === b.id && (
                  <small>
                    {catalog.find((i) => i.id === change.item)?.name}
                    {change.quantity ? " × " + change.quantity : " を削除"}
                  </small>
                )}
              </button>
              {b === active && clearButton}
              <b>{yen(b.sum)}</b>
            </div>
          ))
        ) : active.rows.length ? (
          active.rows.map(
            ({ id, category, name, amount, quantity, discount }) =>
              category === "product" ? (
                <div className="picked picked-product" data-item={id} key={id}>
                  <div>
                    {name}
                    <b>{yen(amount)}</b>
                  </div>
                  <button
                    data-reduce={id}
                    onClick={() => edit(id, true, "selection")}
                    aria-label={name + "を1点減らす、現在" + quantity + "点"}
                  >
                    −
                  </button>
                  <span className="quantity">{quantity}</span>
                  <button
                    data-increase={id}
                    onClick={() => edit(id, false, "selection")}
                    aria-label={name + "を1点追加、現在" + quantity + "点"}
                  >
                    ＋
                  </button>
                </div>
              ) : (
                <div className="picked" data-item={id} key={id}>
                  <div>
                    {name}
                    {discount && <small>{discount}セット割引</small>}
                  </div>
                  <b>{yen(amount)}</b>
                  <button
                    data-reduce={id}
                    aria-label={name + "を外す"}
                    onClick={() => edit(id, true, "selection")}
                  >
                    −
                  </button>
                </div>
              ),
          )
        ) : (
          <p>施術や商品を選んでください</p>
        )}
      </div>
    </section>
  );
}
