import { Fragment } from "react";
import type { Bill } from "../domain/register";
import { useDialog, type Ask } from "./Dialog";
import { yen } from "./shared";
export function People({
  activeButton,
  ask,
  active,
  bills,
  add,
  select,
  remove,
}: {
  activeButton: React.RefObject<HTMLButtonElement | null>;
  ask: Ask;
  active: Bill;
  bills: Bill[];
  add: () => void;
  select: (id: number) => void;
  remove: (id: number) => void;
}) {
  const roster = useDialog();
  const compact = bills.length > 2;
  const index = bills.indexOf(active);
  const canRemove = (b: Bill) => bills.length > 1 || b.sum > 0;
  function discard(source: HTMLButtonElement, b: Bill) {
    function accept() {
      roster.close();
      remove(b.id);
    }
    if (!b.rows.length) return accept();
    ask(source, {
      title: `お客様 ${b.id} を削除しますか？`,
      description: `この方の明細（${yen(b.sum)}）も削除します。「元に戻す」で復元できます。`,
      action: "削除する",
      accept,
    });
  }
  return (
    <>
      <div className="bar">
        <div className="index">
          <button
            id="prev-person"
            aria-label="前のお客様"
            hidden={!compact}
            disabled={!index}
            onClick={() => select(bills[index - 1].id)}
          >
            ‹
          </button>
          <div
            id="people"
            role="group"
            aria-label="入力するお客様"
            className={compact ? "compact" : ""}
          >
            {bills.map((b) => (
              <Fragment key={b.id}>
                <button
                  data-person={b.id}
                  ref={b === active ? activeButton : undefined}
                  aria-pressed={b === active}
                  onClick={() => select(b.id)}
                >
                  お客様 {b.id}
                  <b>{yen(b.sum)}</b>
                </button>
                {b === active && canRemove(b) && (
                  <button
                    id="remove-current"
                    aria-label={`お客様 ${b.id} を削除`}
                    aria-haspopup={b.rows.length ? "dialog" : undefined}
                    onClick={(e) => discard(e.currentTarget, b)}
                  >
                    ×
                  </button>
                )}
              </Fragment>
            ))}
          </div>
          <button
            id="next-person"
            aria-label="次のお客様"
            hidden={!compact}
            disabled={index === bills.length - 1}
            onClick={() => select(bills[index + 1].id)}
          >
            ›
          </button>
        </div>
        <button
          id="list"
          aria-haspopup="dialog"
          onClick={(e) => {
            roster.show(e.currentTarget);
            roster.ref.current?.querySelector<HTMLButtonElement>(
              "[data-switch][aria-pressed=true]",
            )?.focus();
          }}
        >
          一覧 <span>{bills.length}</span>
        </button>
        <button id="add" aria-label="お客様を追加" onClick={add}>
          ＋ <span>追加</span>
        </button>
      </div>
      <dialog ref={roster.ref} id="roster" className="panel" aria-labelledby="roster-title">
        <div className="between">
          <h2 id="roster-title">お客様一覧</h2>
          <button data-dismiss="" onClick={roster.close}>
            閉じる
          </button>
        </div>
        <div id="entries">
          {bills.map((b) => (
            <div className="entry" key={b.id}>
              <button
                data-switch={b.id}
                aria-pressed={b === active}
                onClick={() => {
                  roster.close();
                  select(b.id);
                }}
              >
                お客様 {b.id}
                <b>{b.sum ? yen(b.sum) : "未入力"}</b>
              </button>
              <button
                data-remove={b.id}
                aria-label={`お客様 ${b.id} を削除`}
                aria-haspopup={b.rows.length ? "dialog" : undefined}
                disabled={!canRemove(b)}
                onClick={(e) => discard(e.currentTarget, b)}
              >
                削除
              </button>
            </div>
          ))}
        </div>
      </dialog>
    </>
  );
}
