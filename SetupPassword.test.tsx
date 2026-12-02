import { type App, expect, open, test } from "nsh/test";

const okEnvelope = {
  code: 0,
  message: "ok",
  data: null,
  meta: {},
  trace_id: "test",
};

async function fillPasswords(app: App, value: string) {
  await app.type("text:至少 8 个字符", value);
  await app.type("text:再输入一次", value);
  await app.press("text:设置密码");
}

test("rejects a password shorter than 8 characters", async () => {
  const app = await open("./dev/SetupEntry.tsx", { platform: "web" });

  await app.waitFor("text:设置密码");
  await fillPasswords(app, "short");

  expect(app.texts()).toContain("密码至少需要 8 个字符");
  expect(app.requests()).toHaveLength(0);
});

test("puts the setup token and password in the request", async () => {
  const app = await open("./dev/SetupEntry.tsx", {
    platform: "web",
    network: {
      "POST */api/merchant/auth/setup-password": {
        status: 200,
        body: okEnvelope,
      },
    },
  });

  await app.waitFor("text:设置密码");
  await fillPasswords(app, "password123");

  await app.waitFor("text:密码已设置");

  const request = app
    .requests()
    .find((item) => item.url.includes("/merchant/auth/setup-password"));
  expect(request).toBeDefined();
  expect(JSON.parse(request?.body ?? "{}")).toEqual({
    token: "test-token",
    password: "password123",
  });
});

test("reports an expired invite on 1006", async () => {
  const app = await open("./dev/SetupEntry.tsx", {
    platform: "web",
    network: {
      "POST */api/merchant/auth/setup-password": {
        status: 200,
        body: {
          code: 1006,
          message: "邀请链接已失效",
          data: null,
          meta: {},
          trace_id: "test",
        },
      },
    },
  });

  await app.waitFor("text:设置密码");
  await fillPasswords(app, "password123");

  await app.waitFor(
    "text:邀请链接已失效或已被使用，请联系运营重新发送邀请",
  );
});
