import type { Bill } from "../domain/register";
export function Scan() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 24"
      width="23"
      height="22"
      stroke="currentColor"
      fill="none"
      strokeWidth="2"
    >
      <path d="M1 7V2H7M21 2H27V7M27 17V22H21M7 22H1V17M6 6V18M10 6V18M16 6V18M22 6V18" />
      <path d="M13 6V18M19 6V18" strokeWidth="1" />
    </svg>
  );
}
export function Eye() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="23"
      height="23"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
    >
      <path d="M2 12Q12 -4 22 12Q12 28 2 12Z" />
      <circle cx="12" cy="12" r="3.6" />
    </svg>
  );
}
export const yen = (v: number) =>
  (v < 0 ? "−" : "") + "¥" + Math.abs(v).toLocaleString("ja-JP");
export function reveal(list: HTMLElement | null, row: string) {
  const target = list?.querySelector(row);
  if (!list || !target || getComputedStyle(list).overflowY !== "auto") return;
  const bounds = list.getBoundingClientRect(),
    rect = target.getBoundingClientRect();
  if (rect.bottom > bounds.bottom)
    list.scrollTop += Math.ceil(rect.bottom - bounds.bottom);
  else if (rect.top < bounds.top)
    list.scrollTop += Math.floor(rect.top - bounds.top);
}
export function Clear({
  bill,
  clear,
  mobile = false,
}: {
  bill: Bill;
  clear: () => void;
  mobile?: boolean;
}) {
  return (
    <button
      id={mobile ? "clear-selection" : "clear-bill"}
      disabled={!bill.rows.length}
      aria-label={`お客様 ${bill.id} の明細をクリア`}
      onClick={clear}
    >
      {!mobile && <span>明細を</span>}クリア
    </button>
  );
}
