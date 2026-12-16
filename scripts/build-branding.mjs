import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash, randomUUID } from 'node:crypto';
const require = createRequire(import.meta.url);

async function renderIcon(svg) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({ channel: process.env.CXX_TEST_BROWSER_CHANNEL || 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
    await page.setContent('<style>html,body{margin:0;background:transparent}svg{width:256px;height:256px;display:block}</style>' +
      svg.replace(/<\?xml[^>]*\?>/, ''));
    return await page.locator('svg').screenshot({ omitBackground: true });
  } finally { await browser.close(); }
}

function replaceFile(file, data) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temp, data);
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

/** 源图、生成逻辑和成品都未变时，源码启动无需拉起浏览器。 */
export async function ensureBranding({ file, stamp, svg, render = renderIcon, reuse = true }) {
  const input = createHash('sha256').update(fs.readFileSync(import.meta.filename)).update(svg);
  const signature = png => input.copy().update(png).digest('hex');
  if (reuse && fs.existsSync(file) && fs.existsSync(stamp) &&
      fs.readFileSync(stamp, 'utf8') === signature(fs.readFileSync(file))) return;
  const png = await render(svg);
  replaceFile(file, png);
  fs.mkdirSync(path.dirname(stamp), { recursive: true });
  replaceFile(stamp, signature(png));
}

/** 显式构建始终重新生成窗口图标，缓存标记不进安装包。 */
export async function buildBranding(output, reuse = false) {
  const source = require.resolve('@cxx/icons/assets/38-workspace.svg');
  await ensureBranding({
    file: path.join(output, 'shell-icon.png'),
    stamp: path.resolve(import.meta.dirname, '../.local/shell-icon.sha256'),
    svg: fs.readFileSync(source, 'utf8'),
    reuse,
  });
}
