import { type StubRequest, expect, open, test } from "nsh/test";

function envelope(
  code: number,
  message: string,
  data: unknown = null,
  meta: Record<string, unknown> = {},
) {
  return {
    code,
    message,
    data,
    meta,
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

test("shows and edits shop description", async () => {
  let description = "旧简介";

  const shop = {
    id: "0193a000-0000-7000-8000-000000000002",
    name: "测试店铺",
    description,
    logo_url: "",
    status: "active",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, permissions: ["*"] }),
      },
      "GET */api/merchant/shop": () => ({
        status: 200,
        body: envelope(0, "ok", { ...shop, description }),
      }),
      "PATCH */api/merchant/shop": (request: StubRequest) => {
        const body = JSON.parse(request.body ?? "{}") as {
          description?: string;
        };
        description = body.description ?? description;
        return {
          status: 200,
          body: envelope(0, "ok", { ...shop, description }),
        };
      },
    },
  });

  await app.waitFor("id:sidebar-shop");
  await app.press("id:sidebar-shop");
  await app.waitFor("text:店铺资料");
  await app.waitUntil(() => app.value("id:shop-description") === "旧简介");

  await app.clear("id:shop-description");
  await app.type("id:shop-description", "新的店铺简介");
  await app.press("id:shop-save-description");

  await app.waitFor("text:店铺资料已更新");
  expect(app.value("id:shop-description")).toBe("新的店铺简介");
});

test("lists products and filters by status", async () => {
  let lastUrl = "";

  const product = {
    id: "0193a000-0000-7000-8000-000000000010",
    name: "测试商品",
    subtitle: "副标题",
    status: "on_sale",
    archived: false,
    cover_image_url: "",
    min_price_cents: 1990,
    max_price_cents: 2990,
    sku_count: 2,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, permissions: ["*"] }),
      },
      "GET */api/merchant/products*": (request: StubRequest) => {
        lastUrl = request.url;
        return {
          status: 200,
          body: envelope(
            0,
            "ok",
            { items: [product] },
            { total: 1, page: 1, page_size: 20 },
          ),
        };
      },
    },
  });

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("text:测试商品");

  expect(app.texts()).toContain("¥19.90 – ¥29.90");
  expect(lastUrl).toContain("archived=false");
  expect(lastUrl).toContain("page=1");
  expect(lastUrl).toContain("page_size=20");

  await app.press("id:product-tab-on_sale");
  await app.waitUntil(() => lastUrl.includes("status=on_sale"));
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
