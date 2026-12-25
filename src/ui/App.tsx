import {
  useReducer,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  initial,
  reduce,
  summary,
} from "../domain/register";
import { byId } from "../domain/catalog";
import { People } from "./People";
import { Menu } from "./Menu";
import { Ticket } from "./Ticket";
import { Guest } from "./BillDetails";
import { Header } from "./Header";
import { useRegisterFocus } from "./useRegisterFocus";
import { Eye, yen } from "./shared";
import { useConfirmation, useDialog } from "./Dialog";

const narrow = matchMedia("(max-width:960px)");
function subscribe(fn: () => void) {
  narrow.addEventListener("change", fn);
  return () => narrow.removeEventListener("change", fn);
}
export function App() {
  const checkout = useDialog();
  const openCheckout = useRef<HTMLButtonElement>(null);
  const resumeCheckout = useRef(false);
  const guest = useDialog();
  function showGuest(event: React.MouseEvent<HTMLButtonElement>) {
    // タップでも見出しにフォーカスを移す。キーボード起動時は枠も残す。
    guest.ref.current?.toggleAttribute("data-pointer", event.detail > 0);
    guest.show(event.currentTarget);
  }
  const { ask, confirmation } = useConfirmation();
  const mobile = useSyncExternalStore(subscribe, () => narrow.matches);
  const [state, dispatch] = useReducer(reduce, undefined, initial);
  const { done, change, undo, sales } = state;
  const info = summary(state.order);
  const { active, bills, total, target } = info;
  const {
    person, undoButton, book, chosen, bill, completed, showBill,
    activePerson, send, select, clear, edit,
  } = useRegisterFocus(state, info, dispatch, checkout, mobile);
  const paid = undo.at(-1)?.paid;
  const back = (
    <button
      id="undo"
      ref={undoButton}
      disabled={!undo.length}
      aria-haspopup={paid ? "dialog" : undefined}
      onClick={(event) => {
        if (!paid) {
          send({ type: "undo" });
          return;
        }
        const sale = sales.at(-1);
        if (!sale) return;
        ask(event.currentTarget, {
          title: "前の会計を取り消しますか？",
          description: sale.target + "（" + yen(sale.total) + "）を売上から外し、会計前の明細に戻します。",
          action: "会計を取り消す",
          accept: () => send(
            { type: "cancelSale", revision: state.revision },
            activePerson,
          ),
        });
      }}
    >
      {paid ? "前の会計を取消" : "↶ 元に戻す"}
    </button>
  );
  // 完了画面で修正する間は検索を保ち、次の会計に進んだら定番に戻す。
  const completedSales = sales.length - Number(done);
  const notice = change
    ? `お客様 ${change.person} ${byId.get(change.item)?.name} ${change.quantity}点。`
    : "";
  return (
    <>
      <Header sales={sales} />
      <main>
        <section className="desk" aria-labelledby="services" inert={done}>
          <People
            activeButton={person}
            ask={ask}
            active={active}
            bills={bills}
            add={() => send({ type: "add" }, activePerson)}
            select={select}
            remove={(id) =>
              send({ type: "remove", id }, activePerson)
            }
          />
          <Menu
            book={book}
            chosen={chosen}
            key={completedSales}
            summary={info}
            mobile={mobile}
            clear={clear}
            select={select}
            edit={edit}
            change={change}
            undo={back}
          />
        </section>
        <Ticket
          bill={bill}
          completed={completed}
          showBill={showBill}
          mobile={mobile}
          checkout={checkout}
          opener={openCheckout}
          resume={resumeCheckout}
          showGuest={showGuest}
          state={state}
          summary={info}
          send={send}
          clear={clear}
          select={select}
        />
      </main>
      <Guest {...info} dialog={guest} />
      {confirmation}
      <footer>
        <div className="amount">
          <span id="count">{target}</span>
          <strong id="mobileTotal">{yen(total)}</strong>
        </div>
        <button
          id="preview"
          disabled={!total}
          onClick={showGuest}
        >
          <Eye />
          明細を見せる
        </button>
        <button
          className="action"
          id="open"
          ref={openCheckout}
          aria-describedby="count mobileTotal"
          disabled={!total}
          onClick={(e) => {
            resumeCheckout.current = true;
            checkout.show(e.currentTarget);
          }}
        >
          お会計 <span aria-hidden="true">→</span>
        </button>
      </footer>
      <div className="sr" aria-live="polite" aria-atomic="true" id="notice">
        {notice}
        {target} 合計{total}円
      </div>
    </>
  );
}
