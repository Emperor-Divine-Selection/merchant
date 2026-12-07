import { type StubRequest, expect, open, test } from "nsh/test";

function envelope(code: number, message: string, data: unknown = null) {
  return {
    code,
    message,
    data,
    meta: {},
    trace_id: "test",
  };
}

const merchant = {
  id: "0193a000-0000-7000-8000-000000000001",
  username: "shopkeeper",
  email: "shop@example.com",
  role: "merchant",
  nickname: "测试店主",
  avatar_url: "",
  shop_id: "0193a000-0000-7000-8000-000000000002",
  shop_name: "测试店铺",
  permissions: ["catalog.read"],
  must_change_password: false,
};

test("shows login when /me is unauthenticated", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(1002, "未登录"),
      },
    },
  });

  await app.waitFor("id:login-submit");
  expect(app.texts()).toContain("进入商户中心");
});

test("shows the login error on 1001", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(1002, "未登录"),
      },
      "POST */api/merchant/auth/login": {
        status: 200,
        body: envelope(1001, "密码错误或账号未激活"),
      },
    },
  });

  await app.waitFor("id:login-submit");
  await app.type("id:login-username", "shopkeeper");
  await app.type("id:login-password", "wrong-password");
  await app.press("id:login-submit");

  await app.waitFor("text:用户名或密码错误，或账号尚未激活");
});

test("toggles password visibility", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(1002, "未登录"),
      },
    },
  });

  await app.waitFor("id:login-password-toggle");
  expect(app.accessibility("id:login-password-toggle")?.label).toBe("显示密码");

  await app.press("id:login-password-toggle");
  expect(app.accessibility("id:login-password-toggle")?.label).toBe("隐藏密码");
});

test("forces a password change before entering the shell", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, must_change_password: true }),
      },
      "POST */api/merchant/auth/password": {
        status: 200,
        body: envelope(0, "ok"),
      },
      "POST */api/merchant/auth/logout": {
        status: 200,
        body: envelope(0, "ok"),
      },
    },
  });

  await app.waitFor("text:修改初始密码");
  expect(app.shows("id:sign-out")).toBe(false);

  await app.type("id:force-password-old", "staffpass456");
  await app.type("id:force-password-new", "newpass123");
  await app.type("id:force-password-confirm", "newpass123");
  await app.press("id:force-password-submit");

  await app.waitFor("id:login-submit");
  expect(app.texts()).toContain("密码已修改");

  const request = app
    .requests()
    .find((item) => item.url.includes("/merchant/auth/password"));
  expect(JSON.parse(request?.body ?? "{}")).toEqual({
    old_password: "staffpass456",
    new_password: "newpass123",
  });
});

test("opens account and updates nickname", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", merchant),
      },
      "PATCH */api/merchant/auth/me": (request: StubRequest) => {
        const body = JSON.parse(request.body ?? "{}") as {
          nickname?: string;
        };
        return {
          status: 200,
          body: envelope(0, "ok", { nickname: body.nickname ?? "" }),
        };
      },
    },
  });

  await app.waitFor("id:sidebar-account");
  await app.press("id:sidebar-account");
  await app.waitFor("text:个人中心");
  expect(app.texts()).toContain("测试店主");

  await app.clear("id:account-nickname");
  await app.type("id:account-nickname", "新店名");
  await app.press("id:account-save-profile");

  await app.waitFor("text:昵称已更新");
  await app.waitFor("text:新店名");
  expect(app.shows("id:account-nickname")).toBe(true);
});

test("logs in, shows the shop, and logs out", async () => {
  let loggedIn = false;

  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": () => ({
        status: 200,
        body: loggedIn
          ? envelope(0, "ok", merchant)
          : envelope(1002, "未登录"),
      }),
      "POST */api/merchant/auth/login": () => {
        loggedIn = true;
        return { status: 200, body: envelope(0, "ok") };
      },
      "POST */api/merchant/auth/logout": () => ({
        status: 200,
        body: envelope(0, "ok"),
      }),
    },
  });

  await app.waitFor("id:login-submit");
  await app.type("id:login-username", "shopkeeper");
  await app.type("id:login-password", "password123");
  await app.press("id:login-submit");

  await app.waitFor("text:测试店铺");
  expect(app.texts()).toContain("店铺概览");
  expect(app.texts()).toContain("shopkeeper");
  expect(app.texts()).toContain("catalog.read");

  await app.press("id:sign-out");
  await app.waitFor("id:login-submit");
});
