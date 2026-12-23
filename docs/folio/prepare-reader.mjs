import {
  appendFileSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { createRequire } from "node:module";
const root = resolve(process.argv[2] || "node_modules/zxing-wasm");
const out = new URL("./reader.local/", import.meta.url);
const read = (file) => readFileSync(join(root, "dist", file));
const writer = createRequire(import.meta.url)(
  join(root, "dist/cjs/writer/index.js"),
);
writer.prepareZXingModule({
  overrides: { wasmBinary: read("writer/zxing_writer.wasm") },
});
const { image } = await writer.writeBarcode("2000000000015", {
  format: "EAN-13",
  scale: 4,
});
if (!image) throw Error("サンプルの作成に失敗しました");
mkdirSync(out, { recursive: true });
writeFileSync(
  new URL("sample.png", out),
  new Uint8Array(await image.arrayBuffer()),
);
const binary = read("reader/zxing_reader.wasm").toString("base64");
writeFileSync(
  new URL("reader.js", out),
  read("iife/reader/index.js") +
    '\nZXingWASM.prepareZXingModule({overrides:{wasmBinary:Uint8Array.from(atob("' +
    binary +
    '"),c=>c.charCodeAt(0))}});\n',
);
copyFileSync(join(root, "LICENSE"), new URL("LICENSE", out));
const sample = readFileSync(new URL("sample.png", out)).toString("base64");

appendFileSync(
  new URL("reader.js", out),
  'window.salonSample="data:image/png;base64,' + sample + '";\n',
);
