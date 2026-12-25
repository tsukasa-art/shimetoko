const path = require("node:path");
const { spawn } = require("node:child_process");
async function run() {
  const { preview } = await import("vite");
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  try {
    const scripts =
      process.argv[2] === "timing"
        ? ["scripts/timing.cjs"]
        : ["scripts/web.cjs", "scripts/verify.cjs"];
    for (const script of scripts) {
      const child = spawn(process.execPath, [path.resolve(script)], {
        stdio: "inherit",
        env: {
          ...process.env,
          SALON_WEB_URL: server.resolvedUrls.local[0],
        },
      });
      const status = await new Promise((resolve, reject) => {
        child.on("error", reject);
        child.on("exit", (code) => resolve(code ?? 1));
      });
      if (status !== 0) {
        process.exitCode = status;
        break;
      }
    }
  } finally {
    await server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
