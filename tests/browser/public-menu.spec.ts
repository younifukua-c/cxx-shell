import { test, expect } from "@playwright/test";
const root = "/@fs/" + process.cwd().replace(/\\/g, "/");
test("未登录基础窗口通过同一二级菜单打开本地免费功能，软件主入口仍要求资格", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(async (root) => {
    (window as any).shell?.destroy();
    document.body.replaceChildren();
    const { mountDomShell } = await import(
      root + "/packages/app-shell/src/dom.ts"
    );
    const host = document.createElement("main");
    document.body.append(host);
    const body = (label: string) => {
      const node = document.createElement("section");
      node.textContent = label;
      return node;
    };
    (window as any).opened = [];
    const shell = mountDomShell(host, {
      initialApp: "cxx-foundation",
      apps: [
        {
          id: "cxx-foundation",
          name: "基础窗口",
          accessApplicationId: null,
          sidebar: body("基础侧栏"),
          main: body("基础正文"),
        },
        {
          id: "cxx-process-manager",
          name: "进程管理",
          accessApplicationId: null,
          sidebar: body("进程侧栏"),
          main: body("免费进程正文"),
        },
      ],
      account: {
        read: async () => ({
          identity: null,
          software: [
            {
              applicationId: "source-derived",
              name: "源·派生",
              mode: "SUBSCRIPTION",
              allowed: false,
              reason: "请登录核对资格",
            },
          ],
          currentApplication: {
            applicationId: "cxx-foundation",
            allowed: true,
            reason: "",
          },
        }),
        signIn: async () => {},
        signOut: async () => {},
        openStore: async () => {},
      },
      onApplicationLink: (id: string) => {
        (window as any).opened.push(id);
      },
      onError: (error: Error) => {
        throw error;
      },
    });
    shell.setApplicationMenu([
      {
        id: "source-derived",
        name: "源·派生",
        navigation: [
          { id: "source-derived", name: "源·派生" },
          { id: "cxx-process-manager", name: "进程管理" },
        ],
      },
    ]);
    (window as any).shell = shell;
  }, root);
  const open = async () => {
    await page.getByRole("button", { name: "切换应用", exact: true }).click();
    await page.getByRole("menuitem", { name: "源·派生", exact: true }).hover();
  };
  await open();
  await page
    .getByRole("menuitemradio", { name: "进程管理", exact: true })
    .click();
  await expect(page.getByText("免费进程正文", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).opened)).toEqual([]);
  await open();
  await page
    .getByRole("menuitemradio", { name: "源·派生", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "个人中心", exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).opened)).toEqual([]);
  await page.evaluate(() => (window as any).shell.destroy());
  expect(await page.pageErrors()).toEqual([]);
});
