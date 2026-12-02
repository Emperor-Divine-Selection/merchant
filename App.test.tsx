import { expect, open, test } from "nsh/test";

test("shows the login placeholder outside /setup", async () => {
  const app = await open("./App.tsx", { platform: "web" });

  await app.waitFor("text:商户中心登录页正在建设中");
  expect(app.texts()).toContain("商户中心登录页正在建设中");
});
