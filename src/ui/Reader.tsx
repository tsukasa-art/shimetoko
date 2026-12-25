import { useRef, useState } from "react";
import { products, type Item } from "../domain/catalog";
import type { DialogControl } from "./Dialog";
import { yen } from "./shared";
import wasm from "zxing-wasm/reader/zxing_reader.wasm?url";
const sample = import.meta.env.BASE_URL + "sample.png";
// 同じ設定オブジェクトを渡し、再試行でも初期化済みのWASMを使う。
const overrides = { locateFile: () => wasm };
async function decoder() {
  const lib = await import("zxing-wasm/reader");
  lib.prepareZXingModule({ overrides });
  return lib;
}
export function Reader({
  dialog,
  person,
  insert,
}: {
  dialog: DialogControl;
  person: number;
  insert: (item: Item) => void;
}) {
  const attempt = useRef(0);
  const photo = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [example, setExample] = useState(false);
  const [match, setMatch] = useState<Item>();
  function reset() {
    attempt.current++;
    setMessage("");
    setMatch(undefined);
    setExample(false);
    if (photo.current) photo.current.value = "";
  }
  async function scan(file?: File) {
    reset();
    const token = attempt.current;
    setExample(!file);
    setMessage("読み取り中…");
    try {
      const lib = await decoder();
      const results = await lib.readBarcodes(
        file ?? (await (await fetch(sample)).blob()),
        {
          formats: ["EAN-13", "EAN-8"],
          tryHarder: true,
          maxNumberOfSymbols: 2,
        },
      );
      if (token !== attempt.current) return;
      if (results.length !== 1) {
        setMessage(
          results.length
            ? "1つのコードだけを写してください。"
            : "読み取れませんでした。商品名でも検索できます。",
        );
        return;
      }
      const code = results[0].text;
      const item = products.find((p) => p.jan === code);
      setMatch(item);
      setMessage(
        item
          ? code + "　" + item.name + "　" + yen(item.price)
          : code + " はデモ未登録です。",
      );
    } catch {
      if (token === attempt.current)
        setMessage(
          "読み取りを利用できません。商品名か番号で検索してください。",
        );
    }
  }
  return (
    <dialog
      ref={dialog.ref}
      id="reader"
      className="panel"
      aria-labelledby="reader-title"
      onClose={reset}
    >
      <div className="between">
        <h2 id="reader-title">バーコード読取</h2>
        <button data-dismiss="" onClick={dialog.close}>
          閉じる
        </button>
      </div>
      <p>
        商品のバーコードが写った写真を選んでください。画像は端末内で読み取ります。
      </p>
      <input
        ref={photo}
        id="photo"
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void scan(f);
        }}
      />
      <button
        className="action"
        id="pick"
        onClick={() => photo.current?.click()}
      >
        写真を選ぶ
      </button>
      <button id="sample" onClick={() => void scan()}>
        サンプル画像で試す
      </button>
      {example && <img id="label-image" alt="読取用のサンプル" src={sample} />}
      <p id="result" role="status">
        {message}
      </p>
      {match && (
        <button
          className="action"
          id="insert"
          onClick={() => {
            dialog.close();
            insert(match);
          }}
        >
          お客様 {person} に1点追加
        </button>
      )}
    </dialog>
  );
}
