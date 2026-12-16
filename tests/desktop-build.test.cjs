const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("源码启动复用未变的窗口图标，改图、缺失或损坏后重新生成", async () => {
  const { ensureBranding } = await import("../scripts/build-branding.mjs");
  const root = fs.mkdtempSync(path.join(process.env.CXX_TEST_SESSION_ROOT, "icon-"));
  const file = path.join(root, "shell-icon.png");
  const stamp = path.join(root, "stamp");
  let calls = 0;
  const render = async (svg) => {
    calls++;
    return Buffer.from("image-" + svg);
  };
  const prepare = (svg) => ensureBranding({ file, stamp, svg, render });
  await prepare("a");
  await prepare("a");
  assert.equal(calls, 1);
  await prepare("b");
  assert.equal(fs.readFileSync(file, "utf8"), "image-b");
  fs.unlinkSync(file);
  await prepare("b");
  fs.writeFileSync(file, "damaged");
  await prepare("b");
  assert.equal(calls, 4);
  assert.equal(fs.readFileSync(file, "utf8"), "image-b");
  await assert.rejects(ensureBranding({
    file, stamp, svg: "c", render: async () => { throw Error("render failed"); },
  }), /render failed/);
  await prepare("b");
  assert.equal(calls, 4, "构建失败不得覆盖可用图标或标记");
  await ensureBranding({ file, stamp, svg: "b", render, reuse: false });
  assert.equal(calls, 5, "显式构建不能复用源码启动缓存");
});
