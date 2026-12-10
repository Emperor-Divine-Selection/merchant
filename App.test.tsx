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

test("shows and edits shop address and description", async () => {
  let description = "旧简介";
  let address = "旧地址";
  let lastPatch: Record<string, unknown> | null = null;

  const shop = {
    id: "0193a000-0000-7000-8000-000000000002",
    name: "测试店铺",
    description,
    address,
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
        body: envelope(0, "ok", { ...shop, description, address }),
      }),
      "PATCH */api/merchant/shop": (request: StubRequest) => {
        const body = JSON.parse(request.body ?? "{}") as {
          description?: string;
          address?: string;
        };
        lastPatch = body;
        description = body.description ?? description;
        address = body.address ?? address;
        return {
          status: 200,
          body: envelope(0, "ok", { ...shop, description, address }),
        };
      },
    },
  });

  await app.waitFor("id:sidebar-shop");
  await app.press("id:sidebar-shop");
  await app.waitFor("text:店铺资料");
  await app.waitUntil(() => app.value("id:shop-description") === "旧简介");
  expect(app.value("id:shop-address")).toBe("旧地址");

  await app.clear("id:shop-address");
  await app.type("id:shop-address", "新地址 100 号");
  await app.clear("id:shop-description");
  await app.type("id:shop-description", "新的店铺简介");
  await app.press("id:shop-save-profile");

  await app.waitFor("text:店铺资料已更新");
  expect(app.value("id:shop-address")).toBe("新地址 100 号");
  expect(app.value("id:shop-description")).toBe("新的店铺简介");
  expect(lastPatch).toEqual({
    description: "新的店铺简介",
    address: "新地址 100 号",
  });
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

  expect(app.texts()).toContain("¥19.90 起");
  expect(lastUrl).toContain("archived=false");
  expect(lastUrl).toContain("page=1");
  expect(lastUrl).toContain("page_size=20");

  await app.press("id:product-tab-on_sale");
  await app.waitUntil(() => lastUrl.includes("status=on_sale"));
});

test("keeps list filters reachable in an 800px window", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    width: 800,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, permissions: ["*"] }),
      },
      "GET */api/merchant/products*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          { items: [] },
          { total: 0, page: 1, page_size: 20 },
        ),
      },
      "GET */api/merchant/staff?*": {
        status: 200,
        body: envelope(0, "ok", [], { total: 0, page: 1, page_size: 20 }),
      },
      "GET */api/merchant/roles": {
        status: 200,
        body: envelope(0, "ok", []),
      },
    },
  });

  function rightEdge(selector: string): number {
    const layout = app.layout(selector);
    expect(layout).not.toBeNull();
    return (layout?.x ?? 0) + (layout?.width ?? 0);
  }

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("id:product-search");
  expect(rightEdge("id:product-search")).toBeLessThanOrEqual(800);

  await app.press("id:sidebar-staff");
  await app.waitFor("id:staff-search");
  expect(rightEdge("id:staff-search")).toBeLessThanOrEqual(800);
});

test("opens product detail and publishes", async () => {
  const productId = "0193a000-0000-7000-8000-000000000010";
  let published = false;

  const summary = {
    id: productId,
    name: "测试商品",
    subtitle: "副标题",
    status: "draft",
    archived: false,
    cover_image_url: "",
    min_price_cents: 1990,
    max_price_cents: 1990,
    sku_count: 1,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  const detail = () => ({
    id: productId,
    shop_id: "0193a000-0000-7000-8000-000000000002",
    category: { id: "cat-1", name: "手机" },
    brand: { id: "brand-1", name: "苹果" },
    name: "测试商品",
    subtitle: "副标题",
    description: "商品描述",
    status: published ? "on_sale" : "draft",
    archived: false,
    forced_off_shelf: false,
    forced_off_shelf_reason: "",
    forced_off_shelf_at: "",
    forced_off_shelf_by: "",
    images: [
      {
        image_key: "products/cover.png",
        image_url: "",
        sort_order: 0,
        is_cover: true,
      },
    ],
    skus: [
      {
        id: "sku-1",
        sku_code: "SKU-1",
        spec_values: [
          {
            group_id: "group-1",
            group_name: "颜色",
            value_id: "value-1",
            value: "黑",
          },
        ],
        price_cents: 1990,
        original_price_cents: 2990,
        status: "off_shelf",
      },
    ],
    attributes: [
      {
        attribute_id: "attr-1",
        name: "屏幕",
        input_type: "text",
        value: "6.1 英寸",
      },
    ],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  });

  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, permissions: ["*"] }),
      },
      "GET */api/merchant/products?*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          { items: [summary] },
          { total: 1, page: 1, page_size: 20 },
        ),
      },
      [`GET */api/merchant/products/${productId}`]: () => ({
        status: 200,
        body: envelope(0, "ok", detail()),
      }),
      [`POST */api/merchant/products/${productId}/publish`]: () => {
        published = true;
        return {
          status: 200,
          body: envelope(0, "ok", { id: productId, status: "on_sale" }),
        };
      },
    },
  });

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("text:测试商品");
  await app.press("text:测试商品");

  await app.waitFor("text:商品详情");
  await app.waitFor("text:SKU-1");
  expect(app.texts()).toContain("6.1 英寸");
  expect(app.texts()).toContain("草稿");

  await app.press("id:product-publish");
  await app.waitFor("text:上架商品");
  await app.press("id:product-action-confirm");

  await app.waitFor("text:商品已上架");
  await app.waitFor("text:在售");
  expect(
    app
      .requests()
      .some(
        (request) =>
          request.method === "POST" &&
          request.url.includes(`/merchant/products/${productId}/publish`),
      ),
  ).toBe(true);
});

test("edits product info and images", async () => {
  const productId = "0193a000-0000-7000-8000-000000000011";
  let lastPatch: Record<string, unknown> | null = null;
  let lastImages: { image_key: string; is_cover: boolean }[] | null = null;
  let lastAttributes: Record<string, unknown>[] | null = null;

  const summary = {
    id: productId,
    name: "测试商品",
    subtitle: "副标题",
    status: "draft",
    archived: false,
    cover_image_url: "",
    min_price_cents: 1990,
    max_price_cents: 1990,
    sku_count: 1,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  let detailData: Record<string, unknown> = {
    id: productId,
    shop_id: "0193a000-0000-7000-8000-000000000002",
    category: { id: "cat-1", name: "手机" },
    brand: { id: "brand-1", name: "苹果" },
    name: "测试商品",
    subtitle: "副标题",
    description: "商品描述",
    status: "draft",
    archived: false,
    forced_off_shelf: false,
    forced_off_shelf_reason: "",
    forced_off_shelf_at: "",
    forced_off_shelf_by: "",
    images: [
      {
        image_key: "products/a.png",
        image_url: "url-a",
        sort_order: 0,
        is_cover: true,
      },
      {
        image_key: "products/b.png",
        image_url: "url-b",
        sort_order: 1,
        is_cover: false,
      },
    ],
    skus: [],
    attributes: [
      {
        attribute_id: "attr-1",
        name: "屏幕",
        input_type: "text",
        value: "6.1 英寸",
      },
    ],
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
      "GET */api/merchant/products?*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          { items: [summary] },
          { total: 1, page: 1, page_size: 20 },
        ),
      },
      "GET */api/merchant/brands*": {
        status: 200,
        body: envelope(0, "ok", []),
      },
      "GET */api/merchant/categories/cat-1/attributes": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "attr-1",
            name: "屏幕",
            input_type: "text",
            is_required: true,
            sort_order: 0,
            options: [],
          },
        ]),
      },
      [`GET */api/merchant/products/${productId}`]: () => ({
        status: 200,
        body: envelope(0, "ok", detailData),
      }),
      [`PATCH */api/merchant/products/${productId}`]: (request: StubRequest) => {
        lastPatch = JSON.parse(request.body ?? "{}") as Record<string, unknown>;
        detailData = {
          ...detailData,
          name: (lastPatch.name as string) ?? detailData.name,
          subtitle: (lastPatch.subtitle as string) ?? detailData.subtitle,
          description:
            (lastPatch.description as string) ?? detailData.description,
        };
        return { status: 200, body: envelope(0, "ok", detailData) };
      },
      [`PUT */api/merchant/products/${productId}/images`]: (
        request: StubRequest,
      ) => {
        const body = JSON.parse(request.body ?? "{}") as {
          images?: { image_key: string; is_cover: boolean }[];
        };
        lastImages = body.images ?? [];
        const images = (body.images ?? []).map((image) => ({
          ...image,
          image_url: `url-${image.image_key}`,
        }));
        detailData = { ...detailData, images };
        return { status: 200, body: envelope(0, "ok", detailData) };
      },
      [`PATCH */api/merchant/products/${productId}/attributes`]: (
        request: StubRequest,
      ) => {
        const body = JSON.parse(request.body ?? "{}") as {
          attributes?: Record<string, unknown>[];
        };
        lastAttributes = body.attributes ?? [];
        detailData = {
          ...detailData,
          attributes: (body.attributes ?? []).map((attribute) => ({
            attribute_id: attribute.attribute_id as string,
            name: "屏幕",
            input_type: "text",
            value: (attribute.value_text as string) ?? "",
          })),
        };
        return { status: 200, body: envelope(0, "ok", detailData) };
      },
    },
  });

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("text:测试商品");
  await app.press("text:测试商品");
  await app.waitFor("id:product-edit");
  await app.press("id:product-edit");

  await app.waitFor("text:编辑商品");
  await app.waitUntil(
    () => app.value("id:product-edit-name") === "测试商品",
  );

  await app.clear("id:product-edit-name");
  await app.type("id:product-edit-name", "测试商品改名");
  await app.press("id:product-edit-save");
  await app.waitFor("text:商品资料已更新");
  expect(lastPatch).toMatchObject({ name: "测试商品改名" });

  await app.waitFor("text:屏幕 *");
  expect(app.value("id:product-attribute-attr-1")).toBe("6.1 英寸");
  await app.clear("id:product-attribute-attr-1");
  await app.type("id:product-attribute-attr-1", "6.7 英寸");
  expect(app.value("id:product-attribute-attr-1")).toBe("6.7 英寸");
  await app.press("id:product-attributes-save");
  await app.waitFor("text:商品参数已更新");
  expect(lastAttributes).toEqual([
    { attribute_id: "attr-1", value_text: "6.7 英寸" },
  ]);

  await app.press("id:product-image-cover-1");
  await app.press("id:product-images-save");
  await app.waitFor("text:商品图集已更新");

  expect(lastImages).toEqual([
    { image_key: "products/a.png", sort_order: 0, is_cover: false },
    { image_key: "products/b.png", sort_order: 1, is_cover: true },
  ]);
});

test("edits a SKU price", async () => {
  const productId = "0193a000-0000-7000-8000-000000000012";
  const skuId = "sku-1";
  let lastPrice: Record<string, unknown> | null = null;

  const summary = {
    id: productId,
    name: "测试商品",
    subtitle: "副标题",
    status: "draft",
    archived: false,
    cover_image_url: "",
    min_price_cents: 1990,
    max_price_cents: 1990,
    sku_count: 1,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  let detailData: Record<string, unknown> = {
    id: productId,
    shop_id: "0193a000-0000-7000-8000-000000000002",
    category: { id: "cat-1", name: "手机" },
    brand: null,
    name: "测试商品",
    subtitle: "副标题",
    description: "",
    status: "draft",
    archived: false,
    forced_off_shelf: false,
    forced_off_shelf_reason: "",
    forced_off_shelf_at: "",
    forced_off_shelf_by: "",
    images: [],
    skus: [
      {
        id: skuId,
        sku_code: "BLACK",
        spec_values: [
          {
            group_id: "group-1",
            group_name: "颜色",
            value_id: "value-1",
            value: "黑",
          },
        ],
        price_cents: 1990,
        original_price_cents: 2990,
        status: "on_sale",
      },
    ],
    attributes: [],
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
      "GET */api/merchant/products?*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          { items: [summary] },
          { total: 1, page: 1, page_size: 20 },
        ),
      },
      "GET */api/merchant/brands*": {
        status: 200,
        body: envelope(0, "ok", []),
      },
      "GET */api/merchant/categories/cat-1/attributes": {
        status: 200,
        body: envelope(0, "ok", []),
      },
      "GET */api/merchant/spec-groups": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "group-1",
            name: "颜色",
            sort_order: 0,
            values: [
              { id: "value-1", value: "黑", sort_order: 0 },
              { id: "value-2", value: "白", sort_order: 1 },
            ],
          },
        ]),
      },
      [`GET */api/merchant/products/${productId}`]: () => ({
        status: 200,
        body: envelope(0, "ok", detailData),
      }),
      [`PATCH */api/merchant/skus/${skuId}`]: () => ({
        status: 200,
        body: envelope(0, "ok", detailData),
      }),
      [`PATCH */api/merchant/skus/${skuId}/price`]: (
        request: StubRequest,
      ) => {
        lastPrice = JSON.parse(request.body ?? "{}") as Record<
          string,
          unknown
        >;
        const skus = (
          detailData.skus as {
            price_cents: number;
            original_price_cents: number | null;
          }[]
        ).map((sku) => ({
          ...sku,
          price_cents: lastPrice?.price_cents ?? sku.price_cents,
          original_price_cents:
            lastPrice?.original_price_cents ?? sku.original_price_cents,
        }));
        detailData = { ...detailData, skus };
        return { status: 200, body: envelope(0, "ok", detailData) };
      },
    },
  });

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("text:测试商品");
  await app.press("text:测试商品");
  await app.waitFor("id:product-edit");
  await app.press("id:product-edit");

  await app.waitFor("id:product-sku-edit-sku-1");
  await app.press("id:product-sku-edit-sku-1");

  await app.waitFor("id:product-sku-price");
  expect(app.value("id:product-sku-price")).toBe("19.90");
  await app.clear("id:product-sku-price");
  await app.type("id:product-sku-price", "29.90");
  await app.press("id:product-sku-save");

  await app.waitFor("text:SKU 已更新");
  expect(lastPrice).toMatchObject({
    price_cents: 2990,
    original_price_cents: 2990,
  });
});

test("opens product create wizard and starts with base info", async () => {
  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, permissions: ["*"] }),
      },
      "GET */api/merchant/products?*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          { items: [] },
          { total: 0, page: 1, page_size: 20 },
        ),
      },
      "GET */api/merchant/categories": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "cat-1",
            name: "手机",
            sort_order: 0,
            is_leaf: true,
            children: [],
          },
        ]),
      },
      "GET */api/merchant/brands*": {
        status: 200,
        body: envelope(0, "ok", []),
      },
      "GET */api/merchant/categories/cat-1/attributes": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "attr-1",
            name: "屏幕",
            input_type: "text",
            is_required: true,
            sort_order: 0,
            options: [],
          },
        ]),
      },
    },
  });

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("id:product-create");
  await app.press("id:product-create");

  await app.waitFor("text:新建商品");
  await app.waitFor("text:基础信息");

  await app.press("id:create-next");
  await app.waitFor("text:请选择类目");

  await app.press("id:create-category");
  await app.waitFor("text:手机");
  await app.press("text:手机");
  await app.waitUntil(() =>
    app
      .requests()
      .some((request) =>
        request.url.includes("/merchant/categories/cat-1/attributes"),
      ),
  );
  await app.type("id:create-name", "新商品");

  await app.press("id:create-next");
  await app.waitFor("text:商品图集");
  expect(app.texts()).toContain("还没有商品图，先上传一张");
});

test("updates the attribute select trigger after choosing", async () => {
  const productId = "0193a000-0000-7000-8000-000000000013";

  const summary = {
    id: productId,
    name: "测试商品",
    subtitle: "",
    status: "draft",
    archived: false,
    cover_image_url: "",
    min_price_cents: 0,
    max_price_cents: 0,
    sku_count: 0,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  const detailData = {
    id: productId,
    shop_id: "0193a000-0000-7000-8000-000000000002",
    category: { id: "cat-1", name: "手机" },
    brand: null,
    name: "测试商品",
    subtitle: "",
    description: "",
    status: "draft",
    archived: false,
    forced_off_shelf: false,
    forced_off_shelf_reason: "",
    forced_off_shelf_at: "",
    forced_off_shelf_by: "",
    images: [],
    skus: [],
    attributes: [
      {
        attribute_id: "attr-color",
        name: "颜色",
        input_type: "select",
        value: "黑",
      },
    ],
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
      "GET */api/merchant/products?*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          { items: [summary] },
          { total: 1, page: 1, page_size: 20 },
        ),
      },
      "GET */api/merchant/brands*": {
        status: 200,
        body: envelope(0, "ok", []),
      },
      "GET */api/merchant/spec-groups": {
        status: 200,
        body: envelope(0, "ok", []),
      },
      "GET */api/merchant/categories/cat-1/attributes": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "attr-color",
            name: "颜色",
            input_type: "select",
            is_required: false,
            sort_order: 0,
            options: [
              { id: "opt-black", value: "黑", sort_order: 0 },
              { id: "opt-white", value: "白", sort_order: 1 },
            ],
          },
        ]),
      },
      [`GET */api/merchant/products/${productId}`]: {
        status: 200,
        body: envelope(0, "ok", detailData),
      },
    },
  });

  await app.waitFor("id:sidebar-products");
  await app.press("id:sidebar-products");
  await app.waitFor("text:测试商品");
  await app.press("text:测试商品");
  await app.waitFor("id:product-edit");
  await app.press("id:product-edit");

  await app.waitFor("id:product-attribute-attr-color");
  expect(app.texts()).toContain("黑");

  await app.press("id:product-attribute-trigger-attr-color");
  await app.press("text:白");

  await app.wait(200);
  expect(app.texts()).toContain("白");
  expect(app.shows("text:黑")).toBe(false);
});

test("lists staff, edits role, toggles status, and resets password", async () => {
  let created = false;
  let lastCreate: Record<string, unknown> | null = null;
  let lastRole: Record<string, unknown> | null = null;
  let lastReset: Record<string, unknown> | null = null;
  let lastListUrl = "";

  let staff = {
    id: "staff-1",
    username: "小王",
    email: "wang@example.com",
    role_id: "role-1",
    role_code: "clerk",
    role_name: "店员",
    status: "active",
    must_change_password: false,
    avatar_url: "",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  const createdStaff = {
    ...staff,
    id: "staff-2",
    username: "小李",
    email: "li@example.com",
    must_change_password: true,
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
      "GET */api/merchant/staff?*": (request: StubRequest) => {
        lastListUrl = request.url;
        return {
          status: 200,
          body: envelope(
            0,
            "ok",
            created ? [staff, createdStaff] : [staff],
            { total: created ? 2 : 1, page: 1, page_size: 20 },
          ),
        };
      },
      "GET */api/merchant/roles": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "role-owner",
            code: "owner",
            name: "店主",
            is_protected: true,
            permissions: ["*"],
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
          },
          {
            id: "role-1",
            code: "clerk",
            name: "店员",
            is_protected: false,
            permissions: ["product.view"],
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
          },
          {
            id: "role-2",
            code: "lead",
            name: "主管",
            is_protected: false,
            permissions: ["product.view", "staff.view"],
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
          },
        ]),
      },
      "POST */api/merchant/staff": (request: StubRequest) => {
        lastCreate = JSON.parse(request.body ?? "{}") as Record<
          string,
          unknown
        >;
        created = true;
        return { status: 200, body: envelope(0, "ok", createdStaff) };
      },
      "PATCH */api/merchant/staff/staff-1": (request: StubRequest) => {
        lastRole = JSON.parse(request.body ?? "{}") as Record<
          string,
          unknown
        >;
        staff = {
          ...staff,
          role_id: lastRole.role_id as string,
          role_name: lastRole.role_id === "role-2" ? "主管" : "店员",
          role_code: lastRole.role_id === "role-2" ? "lead" : "clerk",
        };
        return { status: 200, body: envelope(0, "ok", staff) };
      },
      "POST */api/merchant/staff/staff-1/disable": () => {
        staff = { ...staff, status: "disabled" };
        return { status: 200, body: envelope(0, "ok", staff) };
      },
      "POST */api/merchant/staff/staff-1/reset-password": (
        request: StubRequest,
      ) => {
        lastReset = JSON.parse(request.body ?? "{}") as Record<
          string,
          unknown
        >;
        return { status: 200, body: envelope(0, "ok") };
      },
    },
  });

  await app.waitFor("id:sidebar-staff");
  await app.press("id:sidebar-staff");
  await app.waitFor("text:小王");
  expect(app.texts()).toContain("店员");
  expect(lastListUrl).toContain("page=1");
  expect(lastListUrl).toContain("page_size=20");

  await app.press("text:小王");
  await app.waitFor("text:员工详情");
  await app.press("id:staff-detail-role");
  await app.waitFor("text:更换角色组");
  await app.press("id:staff-role-choice-role-2");
  await app.press("id:staff-role-save");
  await app.waitFor("text:角色组已更新");
  expect(lastRole).toMatchObject({ role_id: "role-2" });

  await app.press("text:小王");
  await app.waitFor("text:员工详情");
  await app.press("id:staff-detail-toggle");
  await app.waitFor("text:停用员工");
  await app.press("id:staff-status-confirm");
  await app.waitFor("text:员工已停用");

  await app.press("text:小王");
  await app.waitFor("text:员工详情");
  await app.press("id:staff-detail-reset");
  await app.waitFor("text:重置员工密码");
  await app.type("id:staff-reset-password", "newpass456");
  await app.type("id:staff-reset-confirm", "newpass456");
  await app.press("id:staff-reset-save");
  await app.waitFor("text:密码已重置");
  expect(lastReset).toEqual({ password: "newpass456" });

  await app.press("id:staff-tab-disabled");
  await app.waitUntil(() => lastListUrl.includes("status=disabled"));
  await app.waitFor("text:密码已重置", {
    state: "gone",
    timeout: 7000,
  });

  await app.press("id:staff-create");
  await app.waitFor("id:staff-create-username");
  await app.type("id:staff-create-username", "小李");
  await app.type("id:staff-create-email", "li@example.com");
  await app.type("id:staff-create-password", "staffpass789");
  await app.type("id:staff-create-confirm", "staffpass789");
  await app.press("id:staff-create-role-role-1");
  await app.press("id:staff-create-submit");

  await app.waitFor("text:员工已创建");
  expect(lastCreate).toMatchObject({
    username: "小李",
    email: "li@example.com",
    password: "staffpass789",
    role_id: "role-1",
  });
  await app.waitFor("text:小李");
});

test("manages role groups", async () => {
  let lastCreate: Record<string, unknown> | null = null;
  let lastUpdate: Record<string, unknown> | null = null;
  let deleted = false;

  let roles = [
    {
      id: "role-owner",
      code: "owner",
      name: "店主",
      is_protected: true,
      permissions: ["*"],
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    },
    {
      id: "role-1",
      code: "clerk",
      name: "店员",
      is_protected: false,
      permissions: ["product.view"],
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    },
  ];

  const app = await open("./App.tsx", {
    platform: "web",
    width: 1280,
    height: 800,
    network: {
      "GET */api/merchant/auth/me": {
        status: 200,
        body: envelope(0, "ok", { ...merchant, permissions: ["*"] }),
      },
      "GET */api/merchant/roles": () => ({
        status: 200,
        body: envelope(0, "ok", roles),
      }),
      "GET */api/merchant/permissions": {
        status: 200,
        body: envelope(0, "ok", [
          {
            code: "product.view",
            label: "查看商品",
            group_name: "商品",
            sort_order: 0,
            assignable: true,
          },
          {
            code: "product.publish",
            label: "上下架商品",
            group_name: "商品",
            sort_order: 1,
            assignable: true,
          },
          {
            code: "product.price.edit",
            label: "改价",
            group_name: "商品",
            sort_order: 2,
            assignable: false,
          },
        ]),
      },
      "POST */api/merchant/roles": (request: StubRequest) => {
        lastCreate = JSON.parse(request.body ?? "{}") as Record<
          string,
          unknown
        >;
        const role = {
          id: "role-new",
          code: "new",
          name: lastCreate.name as string,
          is_protected: false,
          permissions: lastCreate.permissions as string[],
          created_at: "2026-12-02T00:00:00Z",
          updated_at: "2026-12-02T00:00:00Z",
        };
        roles = [...roles, role];
        return { status: 200, body: envelope(0, "ok", role) };
      },
      "PATCH */api/merchant/roles/role-1": (request: StubRequest) => {
        lastUpdate = JSON.parse(request.body ?? "{}") as Record<
          string,
          unknown
        >;
        roles = roles.map((role) =>
          role.id === "role-1"
            ? {
                ...role,
                name: (lastUpdate?.name as string) ?? role.name,
                permissions:
                  (lastUpdate?.permissions as string[]) ?? role.permissions,
              }
            : role,
        );
        return {
          status: 200,
          body: envelope(0, "ok", roles.find((role) => role.id === "role-1")),
        };
      },
      "DELETE */api/merchant/roles/role-1": () => {
        deleted = true;
        roles = roles.filter((role) => role.id !== "role-1");
        return { status: 200, body: envelope(0, "ok") };
      },
    },
  });

  await app.waitFor("id:sidebar-roles");
  await app.press("id:sidebar-roles");
  await app.waitFor("text:店员");
  expect(app.texts()).toContain("全部权限");

  await app.press("id:role-create");
  await app.waitFor("id:role-name");
  await app.type("id:role-name", "运营");
  await app.press("id:role-permission-product.view");
  await app.press("id:role-save");
  await app.waitFor("text:角色组已创建");
  expect(lastCreate).toMatchObject({
    name: "运营",
    permissions: ["product.view"],
  });

  await app.press("id:role-edit-role-1");
  await app.waitFor("text:编辑角色组");
  await app.clear("id:role-name");
  await app.type("id:role-name", "资深店员");
  await app.press("id:role-permission-product.publish");
  await app.press("id:role-save");
  await app.waitFor("text:角色组已更新");
  expect(lastUpdate).toMatchObject({
    name: "资深店员",
    permissions: ["product.view", "product.publish"],
  });

  await app.press("id:role-delete-role-1");
  await app.waitFor("text:删除角色组");
  await app.press("id:role-delete-confirm");
  await app.waitFor("text:角色组已删除");
  expect(deleted).toBe(true);
});

test("views and filters audit logs", async () => {
  let lastUrl = "";
  let lastCatalogUrl = "";

  const log = {
    id: "log-1",
    scope: "merchant",
    shop_id: "shop-1",
    actor_id: merchant.id,
    actor_name: "小王",
    action: "merchant.staff.created",
    target_type: "merchant",
    target_id: "0193a000-0000-7000-8000-000000000099",
    target_name: "小李",
    detail: { username: "小李", role_id: "role-1" },
    ip: "10.0.0.8",
    user_agent: "test/1.0",
    created_at: "2026-12-02T00:00:00Z",
  };

  const catalogLog = {
    id: "log-2",
    actor_id: merchant.id,
    actor_name: "小王",
    action: "merchant.product.published",
    target_type: "product",
    target_id: "0193a000-0000-7000-8000-000000000100",
    target_name: "青瓷杯",
    detail: { name: "青瓷杯" },
    ip: "10.0.0.9",
    user_agent: "test/1.0",
    created_at: "2026-12-03T00:00:00Z",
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
      "GET */api/merchant/staff?*": {
        status: 200,
        body: envelope(
          0,
          "ok",
          [
            {
              id: "0193a000-0000-7000-8000-000000000099",
              username: "小李",
              email: "li@example.com",
              role_id: "role-1",
              role_code: "clerk",
              role_name: "店员",
              status: "active",
              must_change_password: false,
              avatar_url: "",
              created_at: "2026-12-02T00:00:00Z",
              updated_at: "2026-12-02T00:00:00Z",
            },
          ],
          { total: 1, page: 1, page_size: 100 },
        ),
      },
      "GET */api/merchant/roles": {
        status: 200,
        body: envelope(0, "ok", [
          {
            id: "role-1",
            code: "clerk",
            name: "店员",
            is_protected: false,
            permissions: ["product.view"],
            created_at: "2026-12-02T00:00:00Z",
            updated_at: "2026-12-02T00:00:00Z",
          },
        ]),
      },
      "GET */api/merchant/audit-meta": {
        status: 200,
        body: envelope(0, "ok", {
          actions: [
            {
              code: "merchant.staff.created",
              label: "创建员工",
              scope: "identity",
              target_types: ["merchant"],
            },
            {
              code: "merchant.staff.disabled",
              label: "停用员工",
              scope: "identity",
              target_types: ["merchant"],
            },
            {
              code: "merchant.product.published",
              label: "商品上架",
              scope: "catalog",
              target_types: ["product"],
            },
          ],
          target_types: [
            { code: "merchant", label: "员工" },
            { code: "product", label: "商品" },
          ],
        }),
      },
      "GET */api/merchant/catalog-audit-logs*": (request: StubRequest) => {
        lastCatalogUrl = request.url;
        return {
          status: 200,
          body: envelope(
            0,
            "ok",
            [catalogLog],
            { total: 1, page: 1, page_size: 20 },
          ),
        };
      },
      "GET */api/merchant/audit-logs*": (request: StubRequest) => {
        lastUrl = request.url;
        return {
          status: 200,
          body: envelope(
            0,
            "ok",
            [log],
            { total: 1, page: 1, page_size: 20 },
          ),
        };
      },
    },
  });

  await app.waitFor("id:sidebar-audit-logs");
  await app.press("id:sidebar-audit-logs");
  await app.waitFor("text:创建员工");
  expect(app.texts()).toContain("小王");
  expect(app.texts()).toContain("员工 · 小李");

  await app.press("id:audit-detail-log-1");
  await app.waitFor("text:审计详情");
  expect(app.texts()).toContain("10.0.0.8");
  await app.press("id:audit-detail-technical");
  await app.waitFor("text:操作码");
  expect(app.texts()).toContain("merchant.staff.created");
  await app.press("id:audit-detail-close");

  await app.press("id:audit-action");
  await app.press("text:停用员工");
  await app.press("id:audit-search");
  await app.waitUntil(() => lastUrl.includes("action=merchant.staff.disabled"));
  expect(lastUrl).toContain("page=1");
  expect(lastUrl).toContain("page_size=20");

  await app.press("id:audit-tab-catalog");
  await app.waitFor("text:商品 · 青瓷杯");
  expect(app.texts()).toContain("商品上架");
  expect(app.texts()).not.toContain("创建员工");

  await app.press("id:audit-action");
  await app.press("text:商品上架 >> nth=1");
  await app.press("id:audit-search");
  await app.waitUntil(() =>
    lastCatalogUrl.includes("action=merchant.product.published"),
  );
  expect(lastCatalogUrl).toContain("page=1");
  expect(lastCatalogUrl).toContain("page_size=20");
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
