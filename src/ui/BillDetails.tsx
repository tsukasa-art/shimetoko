import { Fragment } from "react";
import type { Bill, Summary } from "../domain/register";
import type { DialogControl } from "./Dialog";
import { Brand } from "./Brand";
import { Clear, yen } from "./shared";

type Edit = { active: number; select: (id: number) => void; clear: () => void };
export function Lines({ bills, edit }: { bills: Bill[]; edit?: Edit }) {
  return (
    <>
      {bills.map((b) => (
        <section key={b.id} data-customer={b.id}>
          {(edit || bills.length > 1) && (
            <div className="between sub">
              <span>お客様 {b.id}</span>
              {edit && bills.length > 1 && (
                <button
                  data-edit={b.id}
                  aria-label={`お客様 ${b.id} の明細を修正`}
                  onClick={() => edit.select(b.id)}
                >
                  修正
                </button>
              )}
              {edit?.active === b.id && <Clear bill={b} clear={edit.clear} />}
              {bills.length > 1 && <b>{yen(b.sum)}</b>}
            </div>
          )}
          {b.rows.map((r) => (
            <Fragment key={r.id}>
              <div className="between line" data-item={r.id}>
                <span>
                  {r.name}
                  {r.quantity > 1 ? " × " + r.quantity : ""}
                </span>
                <b>{yen(r.amount)}</b>
              </div>
              {r.discount && (
                <div className="reason">
                  {r.discount}セット割引　{yen(r.price)} → {yen(r.amount)}
                </div>
              )}
            </Fragment>
          ))}
        </section>
      ))}
    </>
  );
}
export function Guest({
  selected, total, all, dialog,
}: Summary & { dialog: DialogControl }) {
  return (
    <dialog ref={dialog.ref} id="guest" aria-labelledby="title">
      <div className="paper">
        <div className="crest">
          <Brand />
        </div>
        <h2 id="title" aria-describedby="due" tabIndex={-1} autoFocus>
          {all ? selected.length + "名様のお会計" : "本日のお会計"}
        </h2>
        <div className="sum">
          <strong id="due">{yen(total)}</strong>
          <span>税込</span>
        </div>
        <div id="detail">
          <Lines bills={selected} />
        </div>
        <p>ご来店ありがとうございました</p>
      </div>
      <button id="back" onClick={dialog.close}>
        <span aria-hidden="true">‹</span> レジに戻る
      </button>
    </dialog>
  );
}
