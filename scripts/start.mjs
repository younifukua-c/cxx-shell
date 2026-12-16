import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(import.meta.url),
  root = path.resolve(import.meta.dirname, "..");
const runner = process.env.npm_execpath;
if (!runner?.includes("pnpm")) throw Error("请通过pnpm start启动");
// 直接准备本地资源，不再为每次启动运行第二个包管理器进程。
await import("./build-desktop.mjs");
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const app = spawn(require("electron"), [root, ...process.argv.slice(2)], {
  cwd: root,
  env,
  stdio: "inherit",
  windowsHide: true,
});
app.once("exit", (code) => {
  process.exitCode = code ?? 1;
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => app.kill(signal));
