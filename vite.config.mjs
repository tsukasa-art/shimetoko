import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  // Vite 7 の変換対象を維持し、iPhone の Safari も明示する。
  build: { target: ["chrome107", "edge107", "firefox104", "safari16", "ios16"] },
});
