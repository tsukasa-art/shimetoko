import { useLayoutEffect, useRef, type Dispatch } from "react";
import type { Action, Register, Summary } from "../domain/register";
import type { DialogControl } from "./Dialog";
import { reveal } from "./shared";

type Restore = () => HTMLElement | null;

export function useRegisterFocus(
  state: Register,
  { active: { id: active }, target }: Summary,
  dispatch: Dispatch<Action>,
  checkout: DialogControl,
  mobile: boolean,
) {
  const { done, change, order } = state;
  const person = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const chosen = useRef<HTMLDivElement>(null);
  const bill = useRef<HTMLDivElement>(null);
  const completed = useRef<HTMLHeadingElement>(null);
  const showBill = useRef<HTMLButtonElement>(null);
  const pending = useRef<Restore | null>(null);
  const prevTarget = useRef(target);
  const prevDone = useRef(done);
  const activePerson = () => person.current;
  function send(a: Action, restore: Restore | null = null) {
    pending.current = restore;
    dispatch(a);
  }
  function select(id: number) {
    checkout.close();
    if (id === active) person.current?.focus({ preventScroll: true });
    else send({ type: "select", id }, activePerson);
  }
  function clear() {
    checkout.close();
    send({ type: "clear" }, () => undoButton.current);
  }
  // 変更で行が消えることがあるため、更新後の一覧内で復帰先を解決する。
  function edit(id: number, minus: boolean, source: "menu" | "selection") {
    send({ type: "item", id, minus }, () => {
      if (source === "selection") {
        const key = minus ? "reduce" : "increase";
        return chosen.current?.querySelector<HTMLButtonElement>(`[data-${key}="${id}"]`)
          ?? undoButton.current;
      }
      const item = `[data-id="${id}"]`;
      const button = (selector: string) =>
        book.current?.querySelector<HTMLButtonElement>(selector);
      return (minus && button(`.minus:enabled${item}`))
        || button(item) || button('nav [aria-pressed="true"]') || null;
    });
  }
  useLayoutEffect(() => {
    if (mobile && done) {
      const modal = checkout.ref.current;
      if (modal && !modal.open) modal.showModal();
    }
    if (done) completed.current?.focus({ preventScroll: true });
    else if (prevDone.current) {
      const destination = mobile && checkout.ref.current?.open ? showBill : person;
      destination.current?.focus({ preventScroll: true });
    }
    if (prevTarget.current !== target) {
      chosen.current?.scrollTo(0, 0);
      bill.current?.scrollTo(0, 0);
    }
    if (change && !done) {
      const row = `[data-item="${change.item}"]`;
      reveal(chosen.current, order.all ? `[data-target="${change.person}"]` : row);
      reveal(bill.current, `[data-customer="${change.person}"] ${row}`);
    }
    const restore = pending.current;
    pending.current = null;
    if (restore) restore()?.focus({ preventScroll: true });
    prevTarget.current = target;
    prevDone.current = done;
  }, [checkout.ref, mobile, state, target, change, done, order.all]);
  return {
    person, undoButton, book, chosen, bill, completed, showBill,
    activePerson, send, select, clear, edit,
  };
}
