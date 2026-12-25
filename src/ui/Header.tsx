import styles from "./Header.module.css";
import { useLayoutEffect, useState } from "react";
import type { Register } from "../domain/register";
import { Lines } from "./BillDetails";
import { useDialog } from "./Dialog";
import { Brand } from "./Brand";
import { yen } from "./shared";

export function Header({ sales }: { sales: Register["sales"] }) {
  const records = useDialog();
  const [reading, setReading] = useState(false);
  const [large, setLarge] = useState(false);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("large", large);
  }, [large]);
  return (
    <>
      <header>
        <h1>
          <Brand />
        </h1>
        {sales.length > 0 && (
          <button
            id="history"
            className={styles.history}
            aria-haspopup="dialog"
            onClick={(e) => {
              setReading(true);
              records.show(e.currentTarget);
            }}
          >
            履歴
          </button>
        )}
        <button
          id="scale"
          className={styles.scale}
          aria-label="文字サイズ切替"
          aria-pressed={large}
          onClick={() => setLarge(!large)}
        >
          <span aria-hidden="true">あ</span>
          {large ? "標準に戻す" : "文字を大きく"}
        </button>
      </header>
      <dialog
        ref={records.ref}
        onClose={() => setReading(false)}
        id="records"
        className={`panel ${styles.records}`}
        aria-labelledby="records-title"
      >
        <div className="between">
          <h2 id="records-title">会計履歴</h2>
          <button onClick={records.close}>閉じる</button>
        </div>
        <p>このデモの履歴は再読み込みで消えます。</p>
        {reading &&
          sales.map((sale, i) => (
            <details key={i}>
              <summary>
                {i + 1}件目　{sale.target}　{yen(sale.total)}
              </summary>
              <Lines bills={sale.bills} />
              <p>
                お預かり {yen(sale.cash)}　お釣り {yen(sale.cash - sale.total)}
              </p>
            </details>
          ))}
        <p>売上合計　{yen(sales.reduce((n, s) => n + s.total, 0))}</p>
      </dialog>
    </>
  );
}
