import path from "node:path";
import { runIsolatedTest } from "./test-session.mjs";
const file = path.resolve(
  import.meta.dirname,
  "../tests/desktop/standalone.test.cjs",
);
const applicationRoot = process.argv
  .find((value) => value.startsWith("--application-root="))
  ?.slice("--application-root=".length);
if (applicationRoot)
  process.env.CXX_SHELL_APPLICATION_ROOT = path.resolve(applicationRoot);
// 仅原生自动化入口默认隐藏窗口。手工使用测试资料启动时仍显示界面。
process.env.PLAYWRIGHT_TEST = "1";
process.exitCode = await runIsolatedTest(
  [
    "--test",
    "--test-concurrency=1",
    path.resolve(
      import.meta.dirname,
      "../tests/desktop/restart-window.test.cjs",
    ),
    file,
    path.resolve(import.meta.dirname, "../tests/desktop/branding.test.cjs"),
    path.resolve(
      import.meta.dirname,
      "../tests/desktop/product-access.test.cjs",
    ),
  ],
  240000,
);
