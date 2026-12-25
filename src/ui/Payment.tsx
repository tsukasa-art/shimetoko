import { useRef } from "react";
import { cashPresets, checkPayment } from "../domain/register";
import { yen } from "./shared";

export function Payment({
  raw,
  preset,
  update,
  total,
  target,
  remember,
  pay,
}: {
  raw: string;
  preset: string;
  update: (raw: string, preset: string) => void;
  total: number;
  target: string;
  remember: (e: React.MouseEvent) => void;
  pay: (cash: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const balance = useRef<HTMLDivElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const { amount, short, accepted } = checkPayment(raw, total);
  const invalid = accepted === null;
  function set(value: string, key = "") {
    update(value, key);
  }
  function finish() {
    input.current?.blur();
    balance.current?.focus({ preventScroll: true });
    confirm.current?.scrollIntoView({ block: "nearest" });
  }
  // 入力完了ボタンが指を離す前に消えて座標が変わるのを防ぐ。
  function keep(e: React.PointerEvent) {
    if (document.activeElement === input.current) e.preventDefault();
  }
  return (
    <form
      id="pay"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid) pay(raw);
      }}
    >
      <div className="payment-entry">
        <label htmlFor="cash">お預かり</label>
        <span className="field">
          ¥
          <input
            id="cash"
            type="text"
            ref={input}
            inputMode="numeric"
            enterKeyHint="done"
            autoComplete="off"
            maxLength={11}
            placeholder="金額"
            aria-describedby="balance"
            disabled={!total}
            value={raw}
            onFocus={(e) => e.target.select()}
            onBlur={() => {
              if (amount !== null) set(amount.toLocaleString("ja-JP"), preset);
            }}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault();
                finish();
              }
            }}
          />
          <button
            type="button"
            id="clear-cash"
            aria-label="お預かり金額をクリア"
            disabled={!raw}
            onPointerDown={keep}
            onClick={() => {
              set("");
              input.current?.focus();
            }}
          >
            <span aria-hidden="true">×</span>
          </button>
        </span>
      </div>
      <div className="cash-options">
        <button
          type="button"
          id="finish-input"
          onPointerDown={keep}
          onClick={finish}
        >
          入力を終える
        </button>
        <div id="quick">
          {["exact", ...cashPresets(total).map(String)].map((key) => {
            const value = key === "exact" ? total : Number(key);
            return (
              <button
                key={key}
                type="button"
                data-yen={key}
                disabled={checkPayment(String(value), total).accepted === null}
                aria-current={preset === key ? true : undefined}
                onPointerDown={keep}
                onClick={() => {
                  input.current?.blur();
                  set(value.toLocaleString("ja-JP"), key);
                }}
              >
                {key === "exact"
                  ? "ちょうど"
                  : value.toLocaleString("ja-JP") + "円"}
              </button>
            );
          })}
        </div>
      </div>
      <div
        className={"between" + (raw && invalid ? " short" : "")}
        id="balance"
        ref={balance}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        tabIndex={-1}
      >
        <span id="label">
          {raw && amount === null
            ? "数字で入力してください"
            : short
              ? "不足額"
              : "お釣り"}
        </span>
        <strong id="value">
          {amount === null ? "—" : yen(Math.abs(amount - total))}
        </strong>
      </div>
      <button
        className="action"
        id="confirm"
        ref={confirm}
        aria-describedby="total balance"
        disabled={invalid}
        onPointerDown={keep}
        onKeyDown={(e) => {
          if (e.repeat || e.nativeEvent.isComposing) e.preventDefault();
        }}
        onClick={remember}
      >
        {target}の会計を確定
      </button>
    </form>
  );
}
