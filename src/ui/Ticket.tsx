import type { DialogControl } from "./Dialog";
import { useLayoutEffect, useRef, useState } from "react";
import type { Summary, Action, Register } from "../domain/register";
import { Clear, Eye, yen } from "./shared";
import { Lines } from "./BillDetails";
import { Payment } from "./Payment";

type Props = {
  bill: React.RefObject<HTMLDivElement | null>;
  completed: React.RefObject<HTMLHeadingElement | null>;
  showBill: React.RefObject<HTMLButtonElement | null>;
  mobile: boolean;
  checkout: DialogControl;
  opener: React.RefObject<HTMLButtonElement | null>;
  resume: React.RefObject<boolean>;
  showGuest: (source: HTMLButtonElement) => void;
  state: Register;
  summary: Summary;
  send: React.Dispatch<Action>;
  select: (id: number) => void;
  clear: () => void;
};
export function Ticket({
  bill, completed, showBill,
  state, summary, send, select, clear, mobile, checkout, opener, resume, showGuest,
}: Props) {
  const { done, revision } = state;
  const { active, selected, filled, total, target, all, sum } = summary;
  // 預かり金は画面の向きが変わっても保持し、注文の版が変わったら破棄する。
  const [draft, setDraft] = useState({ revision, raw: "", preset: "" });
  const current = draft.revision === revision ? draft : null;
  // 同じ入力を保ったまま「戻る」やEscで閉じた場合、幅変更では再開しない。
  const wasMobile = useRef(mobile);
  useLayoutEffect(() => {
    if (mobile && !wasMobile.current && current?.raw && resume.current && !done &&
        !document.querySelector("dialog[open]")) {
      if (opener.current) checkout.show(opener.current);
    }
    wasMobile.current = mobile;
  }, [mobile, current, done, checkout, opener, resume]);
  const sale = state.sales.at(-1);
  const next = state.order.people.find(
    (p) => !selected.some((b) => p.id === b.id),
  );
  const last = useRef<{ x: number; y: number; time: number } | null>(null);
  function remember(e: React.MouseEvent) {
    last.current = e.detail
      ? { x: e.clientX, y: e.clientY, time: e.timeStamp }
      : null;
  }
  function proceed(e: React.MouseEvent, action: "next" | "correct") {
    const point = last.current;
    if (
      point &&
      e.detail &&
      e.timeStamp - point.time < 450 &&
      Math.hypot(e.clientX - point.x, e.clientY - point.y) <= 24
    )
      return;
    if (action === "next") checkout.close();
    send({ type: action });
  }
  const ticket = (
    <section className="ticket" aria-label="ご利用明細">
      <div className="head">
        <h2>お会計</h2>
        <button id="close" hidden={done} onClick={() => {
          resume.current = false;
          checkout.close();
        }}>
          ‹ 戻る
        </button>
      </div>
      <div
        id="scope"
        role="group"
        aria-label="会計の対象"
        hidden={done || filled.length < 2 || (!active.sum && !all)}
      >
        <button
          id="one"
          aria-label={`この方だけ、お客様 ${active.id}、${yen(active.sum)}`}
          disabled={!active.sum}
          aria-pressed={!all}
          onClick={() => send({ type: "scope", all: false })}
        >
          この方だけ<b>{yen(active.sum)}</b>
        </button>
        <button
          id="all"
          aria-label={`${filled.length}名まとめて、${yen(sum)}`}
          aria-pressed={all}
          onClick={() => send({ type: "scope", all: true })}
        >
          {filled.length}名まとめて<b>{yen(sum)}</b>
        </button>
      </div>
      <div id="bill" ref={bill} role="region" aria-label="会計の内訳" tabIndex={0}>
        {total ? (
          <Lines
            bills={selected}
            edit={done ? undefined : { active: active.id, select, clear }}
          />
        ) : (
          <p>
            お客様 {active.id} の施術や商品を選んでください。
            <Clear bill={active} clear={clear} />
          </p>
        )}
      </div>
      <div className="summary">
        <div className="between total">
          <span>
            合計<span className="tax">（税込）</span>
          </span>
          <strong id="total">{yen(total)}</strong>
        </div>
        <button
          id="show"
          ref={showBill}
          hidden={done}
          disabled={!total}
          onClick={(e) => showGuest(e.currentTarget)}
        >
          <Eye />
          明細を見せる
        </button>
      </div>
      {done && sale ? (
        <div id="done">
          <h2 ref={completed} tabIndex={-1} aria-describedby="paid change">
            会計が完了しました
          </h2>
          <div className="between" id="paid">
            お預かり<b id="given">{yen(sale.cash)}</b>
          </div>
          <div className="between" id="change">
            お釣り<strong id="returned">{yen(sale.cash - sale.total)}</strong>
          </div>
          <button id="correct" onClick={(e) => proceed(e, "correct")}>
            会計を取り消して修正
          </button>
          <button
            id="next"
            className="action"
            onClick={(e) => proceed(e, "next")}
          >
            {next ? "お客様 " + next.id + " の入力へ" : "次のお客様へ"}
          </button>
        </div>
      ) : (
        <Payment
          key={revision}
          raw={current?.raw ?? ""}
          preset={current?.preset ?? ""}
          update={(raw, preset) => {
            if (!mobile) resume.current = true;
            setDraft({ revision, raw, preset });
          }}
          total={total}
          target={target}
          remember={remember}
          pay={(cash) => send({ type: "pay", cash, revision })}
        />
      )}
      <p className="fine">再読み込みで最初のデモに戻ります</p>
    </section>
  );
  if (!mobile) return <div id="host">{ticket}</div>;
  return (
    <dialog
      ref={checkout.ref}
      id="checkout"
      aria-label="お会計"
      aria-describedby="count total"
      onCancel={(e) => {
        if (done) e.preventDefault();
        else resume.current = false;
      }}
    >
      {ticket}
    </dialog>
  );
}
