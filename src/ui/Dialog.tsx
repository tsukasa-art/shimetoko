import styles from "./Dialog.module.css";
import { useLayoutEffect, useRef, useState } from "react";

// iOSでも閉じた後に起点へ戻れるよう、開く直前にボタンへフォーカスする。
export function useDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  function show(source: HTMLButtonElement) {
    source.focus({ preventScroll: true });
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function close() {
    ref.current?.close();
  }
  return { ref, show, close };
}

export type DialogControl = ReturnType<typeof useDialog>;

type Request = {
  title: string;
  description: string;
  action: string;
  accept: () => void;
};
export type Ask = (source: HTMLButtonElement, request: Request) => void;

export function useConfirmation() {
  const [request, setRequest] = useState<Request | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const ask: Ask = (source, next) => {
    source.focus({ preventScroll: true });
    setRequest(next);
  };
  // 対象と金額がDOMに反映されてから開く。
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!request || !dialog || dialog.open) return;
    dialog.showModal();
    // 拡大時は見出しから読み始める。全体が収まれば安全な「戻る」を選ぶ。
    if (dialog.scrollHeight <= dialog.clientHeight) back.current?.focus();
    dialog.scrollTop = 0;
  }, [request]);

  function dismiss() {
    ref.current?.close();
    setRequest(null);
  }
  const confirmation = (
    <dialog
      ref={ref}
      id="confirmation"
      className={`panel ${styles.confirmation}`}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-description"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      {request && (
        <>
          <h2 id="confirm-title" tabIndex={-1} autoFocus>
            {request.title}
          </h2>
          <p id="confirm-description">{request.description}</p>
          <div className={styles.actions}>
            <button ref={back} data-dismiss="" onClick={dismiss}>
              戻る
            </button>
            <button
              data-accept=""
              onClick={() => {
                dismiss();
                request.accept();
              }}
            >
              {request.action}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
  return { ask, confirmation };
}
