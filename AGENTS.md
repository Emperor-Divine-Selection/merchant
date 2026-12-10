# merchant — runeshop 商户端

> 这份文档是 merchant 仓库的 **agent 工作说明 + 局部规格**。
> 后端契约的唯一真相是 `../runeshop/AGENTS.md` 的 §5 / §6 / §7；设计风格与 `../operator/AGENTS.md` 保持一致。
> 最后更新：2026-12-09

## 0. 当前状态

- 前端已完成：设密页、登录页、`/me` 认证门、强制改密页、Dashboard（店铺 + 账号 + 权限）、侧栏 / NavStack 路由壳、明暗主题。
- 壳已对齐 operator：232px 侧栏、64px 顶栏、侧栏账号区、Toast、统一错误文案、头像组件。
- 已接接口：认证、店铺、商品 / 字典、员工 / 角色组、审计。
- UI 已按 operator 对齐：232 / 64 壳尺寸、48 行高、520 / 720 / 420 弹窗、所有模态框右上角 X。
- 后端最新：runeshop `ff51313`（2026-12-09）。商户认证、店铺资料（含地址）、商品全链路、字典读取、员工 / 角色组、身份 / 商品审计、商户订单（列表 / 详情 / 发货）都已就绪。
- `must_change_password = true` 的账号登录后先进入强制改密页，不再卡在业务接口的 `1008`。
- 账号资料页已通：昵称、头像上传/移除、主动改密；侧栏底部账号区进入。
- 店铺资料页已通：店铺信息、状态、简介编辑、logo 上传；后端已支持地址（`address`），页面待接；侧栏入口按 `shop.profile.view` 过滤。
- 商品列表已通：状态 / 归档 / 关键词筛选、分页、价格区间、SKU 数；侧栏入口按 `product.view` 过滤。
- 商品详情已通：图集、描述、参数、SKU、强制下架原因；支持上架 / 下架 / 归档 / 恢复。
- 商品编辑已通：名称 / 副标题 / 描述 / 品牌，图集上传、设封面、排序、移除（整体替换）。
- 商品参数编辑已通：按类目参数加载，text / number / select，必填校验，整体替换。
- 商品 SKU 编辑已通：改价 / 划线价 / 编码 / 启停 / 新增组合 / 删除；组合创建后不可变。
- 商品创建向导已通：类目 / 基础信息 / 图集 / 参数 / SKU 组合，提交后跳到新商品详情。
- 员工列表 / 建号 / 换组 / 停用 / 启用 / 重置密码已通；店主账号不可操作。
- 角色组已通：列表、建组、改名、勾权限、删组；受保护组不可改删。
- 审计日志已通：身份 / 商品两个范围，各自动作 / 对象 / 时间过滤、分页、详情（含 JSON detail）。
  商品范围走 `/merchant/catalog-audit-logs`，只返回本店；名称是写入时快照。
- 2026-12-07 真实后端 API 验收通过：申请 → 审批 → Mailpit → 设密 → 登录 → 角色 / 员工 → 商品 → 审计；
  员工 `must_change_password`、`1008`、改密后权限生效也已验证。
- 商家端第一版功能已齐；下一刀：整体手工验收（建号 → 角色组 → 商品 → 员工 → 审计）。
- 交易域：库存设置 / 查询、商户订单列表 / 详情 / 发货已就绪；顾客侧支付 / 退款不在商户端做。订单页待接。

## 1. 定位与边界

**是什么**

- runeshop 的商户中心：设密 / 登录 / 店铺资料 / 商品管理 / 员工与角色组 / 审计。
- 它是后端契约的可视化探针：让商户认证、Cookie、权限、错误码在界面上真正跑一遍。
- 这是学习项目，主要目标是**学透服务间通信**；前端越薄，后端切片推进越快。

**不是什么**

- 不是运营端 `operator/`，也不是用户商店 `storefront/`。
- 不是入驻申请提交页：`POST /merchant/applications` 是公开接口，属于申请人侧，merchant 中心不做。
- 不碰后端代码；契约以 runeshop 文档为准。
- 不做 SSR / 移动端 / 通用后台框架；先把商户日常操作跑通。

**独立性**

- 与 `runeshop/`、`operator/` 平级，独立 git 仓库。
- 不引入 bun / Vite：构建、测试、dev server 都由 `nsh` 管。

## 2. 设计风格（与 operator 一致）

目标气质：**干净、克制、带一点科幻感的运营后台**，不是花哨的赛博朋克。

### 两套主题

- **暗夜秘仪**：近黑靛蓝底，青色主色，紫色点缀
- **白昼秘仪**：羊皮纸底，墨紫文字，青绿主色，少量金色

### 颜色 token

不要在组件里散写颜色，优先用：

```text
bg-background   bg-card   bg-muted
text-foreground text-muted-foreground
border-border   text-primary   text-destructive
```

`nsh.json` 已复制 operator 的 light/dark token：

| token | light | dark |
|---|---|---|
| background | `#f2ede3` | `#07070f` |
| foreground | `#221a33` | `#e9e6ff` |
| card | `#fbf7ee` | `#10101c` |
| border | `#d8cdb8` | `#2b2645` |
| primary | `#0f8fa0` | `#52e5ff` |
| primary-foreground | `#ffffff` | `#07070f` |
| muted-foreground | `#6f657f` | `#8b86ad` |
| accent | `#6d4aff` | `#a78bfa` |
| destructive | `#b8324f` | `#ff5c7a` |

状态色（待审/通过/拒绝/冻结/停用）集中在 `StatusPill`，用 light/dark 两套 palette，不要散在页面里。

### 布局

当前 operator 的硬尺寸（merchant 已对齐）：

- 侧栏 **232px**。
- 顶栏 **64px**。
- 内容区 `p-6`，页面根容器用 `w-full flex-1 bg-background`；不要用 `max-w` 把后台页面收窄。
- 页面头部统一三层：
  - eyebrow：10px，uppercase，tracking 0.3em，muted
  - 标题：24px，semibold，tracking 0.04em
  - 说明：12px，muted
- 普通表格：表头 40px，行高 48px。
- 商品列表因为有封面图，行高可以 56px。
- 卡片：`rounded-xl border border-border bg-card`；内部分组用 `rounded-xl border border-border bg-background/40 p-5`。
- 分组标题：10px，uppercase，tracking 0.2em，muted。

### 列表和表格

- 列表用来扫读和做决定，不是数据库浏览器。
- 列表里不要出现 UUID；技术 ID 只在排障时放进折叠的「技术信息」，主界面不展示。
- 主列放人能认出的信息：名称、账号、店铺、状态、数量、时间。
- 表头文字 10px，uppercase，tracking 0.16em，muted。
- 单元格 `px-4`；行底 `border-b border-border`；hover 用 `bg-muted/40`。
- 空状态、加载骨架、错误重试必须有。
- 分页页码之间保留 10px 间距。

### 按钮

- 主按钮：`rounded-md bg-primary px-3 py-2`，文字 12px semibold `text-primary-foreground`。
- 次按钮：`rounded-md border border-border px-3 py-2`，文字 12px muted，hover `bg-muted`。
- 危险按钮：`border-destructive/30 bg-destructive/10 text-destructive`；只有最终确认才用实心 `bg-destructive`。
- 行内小操作：`px-2.5 py-1.5`，文字 11px。
- 提交中禁用并显示 busy，不允许重复点击。

### 状态徽章

所有状态统一走一个 `StatusPill`：

- `rounded-full border px-2.5 py-1`
- 圆点 6px，文字 11px medium，间距 6px
- 成功：绿色；提醒：琥珀色；危险：红色；中性：`border-border bg-muted/40 text-foreground/70`
- 状态到颜色、文案的映射集中在组件里，不要每个页面自己写一套。
- 列表和详情使用同一个徽章。

### 弹窗

- 详情：720px，居中。
- 表单：520px，居中。
- 删除 / 小确认：420px，居中。
- 卡片：`rounded-2xl border border-border bg-card`。
- 背景 120ms 淡入；卡片 150ms 淡入。
- 不要缩放、不要上下位移；退场约 200ms 后再卸载。
- 同一时间只开一个弹窗。
- 破坏性操作优先在详情底部内联确认，不要随便再叠一层弹窗。
- 所有模态框右上角必须有 X；表单 / 确认框统一用 `DialogHeader`，详情用各自 header 的关闭按钮。
- 提交中禁用 Esc 和点遮罩关闭。

### Toast

- 右上角 380px 卡片，左侧 3px 状态色条，32px 图标色块。
- 标题 14px，描述 12px / 行高 20px。
- 成功 3.2 秒，信息 4.2 秒，错误 6 秒。
- 悬停展开并暂停计时；右滑或 Esc 关闭。
- 统一用 `toast.success / error / info`，不要手写 alert 或临时浮层。

### 表单

- 标签在上，hint 在右，10px muted。
- 输入框：`rounded-lg border border-border bg-background px-3 py-2.5`，focus `border-primary`。
- 错误在表单内联显示，`text-destructive`。
- 提交前校验空值、长度和格式；提交中禁用按钮。

### 图片 / 头像

- 有真实图片就显示图片，没有就用首字方块兜底。
- 店铺 / 品牌 / 商品用圆角方形；人用圆形。
- 统一走 `EntityAvatar` 一类组件，不要每页自己拼 Avatar。
- 没有真实图片字段时不要硬塞装饰图。

### 错误提示

- 页面里不要出现 HTTP、JSON、RPC、502、trace 这类技术词。
- 使用人话：
  - 「没有权限」
  - 「店铺名已被占用」
  - 「这个商户已被冻结」
  - 「服务暂时不可用，请稍后重试」
- 业务失败也常是 HTTP 200，结果看 `code`。
- `1002` 回登录；`1005` 无权限；`1006` 状态已变更并刷新；`1008` 强制改密；`5000` 服务异常并保留重试。
- 统一走 `apiErrorMessage`，不要每页自己拼错误文案。

### 权限

- 侧栏入口和危险按钮按权限隐藏；服务端仍会再拦。
- `permissions` 可能是 `["*"]`，先走通配。
- 动作按钮按 `create / edit / delete / freeze` 等细粒度权限隐藏。

### 图标

- 用 `nsh-icon` + `nsh-icon-tabler`，不要自己维护 SVG：

```tsx
import { Icon } from "nsh-icon";
import { Moon, Sun } from "nsh-icon-tabler";

<Icon icon={Moon} size={14} class="text-muted-foreground" />
```

- 颜色跟随文字：`class="text-*"`；不要用 emoji、本地 SVG 或 React 图标库。
- NSH 0.9.0 继续 pin `0.2.2`：0.2.3 依赖 nsh-core 0.8，会和 0.9 撞版本。
- web test 前先 `rustup target add wasm32-unknown-unknown`。
- 图标只用于功能性动作（返回、登出、主题切换）；不要为了装饰硬塞图标。

### 明暗切换

- `stores/theme.ts`：`mode` signal + `setColorScheme` + `Storage` 持久化。
- 登录页和顶栏都放切换按钮。
- 默认暗色；用户选择要跨刷新保留。

### 禁止

- 多层 `radial-gradient` / 带 `rgba()` 的复杂渐变：NSH 的 `backgroundImage` 会报 invalid。
- 需要氛围时用**单层** `radial-gradient`，或者纯色 + 细边框。
- 不要在组件里写死十六进制颜色；状态色例外。
- 不要用 emoji 当图标。
- 不要为了“好看”加满屏动效；150–200ms 足够，尊重 reduced motion。
- 页面切换不做动画：`NavPage` 统一 `animation="none"`；只有 Toast / 弹窗保留 120–150ms 淡入淡出。

## 3. 技术栈

| 项 | 选择 | 说明 |
|---|---|---|
| 运行时 / 构建 | NSH 0.9.0 | `nsh run` / `nsh build` / `nsh test` / `nsh check` |
| 语言 | TSX | `signal` / `resource`；不是 React |
| 目标 | `web` | `nsh run --target web` |
| UI | NSH 内置组件 | `View` / `Text` / `Button` / `Input` / `Dialog` 等 |
| 图标 | `nsh-icon` + Tabler | `nsh add nsh-icon@=0.2.2` / `nsh add nsh-icon-tabler@=0.2.2`；颜色用 `text-*` |
| 样式 | 主题 token | `nsh.json` light/dark；不要散写颜色 |
| 状态 | `signal` | 全局只放会话 / 主题；服务器数据页面级 `resource` |
| 路由 | `NavStack` | 登录后的页面栈；设密/登录可按 URL 切换 |

> `runeshop/AGENTS.md` §17 原写 merchant 是 Vue 3.5 + Vite + Naive UI；本项目已改用 NSH TSX。以本文件为准，runeshop §17 待同步。

## 4. 运行与开发

```bash
# 后端（runeshop 仓库）
# identity :50051 / gateway :8080

# merchant dev server：固定 8791（8790 是 operator）
cd ~/Projects/merchant
nsh run --target web --port 8791

# 另一个终端：同源代理
caddy run --config ~/Projects/merchant/dev/Caddyfile
# 打开 http://localhost:5174/
```

`dev/Caddyfile`：

```caddyfile
{
    admin off
}

http://localhost:5174 {
    # nsh dev server 没有 SPA fallback：/setup、/login 内部重写到 /
    # 地址栏不变，?token=... 保留
    @public path /setup* /login*
    rewrite @public /

    handle_path /api/* {
        reverse_proxy 127.0.0.1:8080
    }
    handle {
        reverse_proxy 127.0.0.1:8791
    }
}
```

- `admin off` 必须有：operator 的 Caddy 已经占了 `:2019`，第二个实例不能抢。
- `rewrite @public /` 必须有：`nsh run` 对 `/setup`、`/login` 直接 404；Caddy 只做内部重写，地址栏和 query 都不变。
- `MERCHANT_APP_URL=http://localhost:5174`，邮件里的 `/setup?token=...` 会落到这里。
- **全程只用 `localhost`**，不要混用 `127.0.0.1`；Caddy 的 site block 只匹配 `localhost`。
- 检查 / 测试：`nsh check`、`nsh test --target web`。
- 升级 NSH 用 `nsh upgrade`；`nsh update` 只更新 `nsh.lock` 里的 nshm。
- **NSH 0.9.0（2026-12-09）**：已升级并验证，`nsh check` 通过，25 个测试全过。0.9 可用容器查询（`@container`、`@[700px]:`）、任意值里的 `calc()` / `var()`、`nsh test` 覆盖率、`app.clock` 等。
- **0.9.0 web 测试已知问题**：`nsh test --target web` 可能在 `nsh-testing` 的 wasm32 编译处报 `Screen::chain` 错误；上游修复是 `24aaed6`，本机已按该修复给 cargo 缓存打补丁。等 0.9.1 / nightly 后可去掉。
- 本地现有测试账号（不是种子数据，重建库后要重新创建）：
  - `mailtest` / `mailpass999`（店主）
  - `mailtest2` / `mailpass456`
  - `staff1` / `staffpass456`（员工，含商品 / 审计权限；首次登录需改密）
- 新商户走：运营审批 → Mailpit（`:8025`）拿设密链接 → 设密 → 登录。

## 5. 后端契约（唯一真相：runeshop/AGENTS.md §5–§7）

### 5.1 信封

```ts
type Meta = { total?: number; page?: number; page_size?: number };
type Api<T> = {
  code: number;
  message: string;
  data: T | null;
  meta: Meta;       // 恒存在，可能是 {}
  trace_id: string;
};
```

- 业务失败也是 HTTP 200，看 `code`
- `data` 失败为 `null`；`meta` 是 `{}` 不是 `null`
- 时间 RFC3339 UTC；ID 是 UUID v7

### 5.2 当前后端可用接口（runeshop `8d4baa1`，2026-12-08）

下面列出的就是**当前全部可用接口**；没列出的接口后端还没做。
最近新增：

- `GET /merchant/catalog-audit-logs`：本店商品 / SKU 审计
- 审计名称快照 `actor_name` / `target_name`、`keyword` 搜索、`GET /merchant/audit-meta`
- 商户审计 `from_date` / `to_date`（东八区，含首尾两天）
- 商户订单：`GET /merchant/orders`、`GET /merchant/orders/{order_no}`、`POST /merchant/orders/{order_no}/ship`
- 权限新增 `order.view` / `order.ship`（可授给自建角色组）
- 店铺资料新增 `address`（`≤255` 字，可清空）

暂不可用（后端尚未实现）：

- 员工 / 角色详情接口
- 商品类目 / 品牌筛选
- 通知中心
- 售后（退款申请 / 审核）、分账 / Stripe Connect、运营端全平台订单

后端最新进度以 `../runeshop/AGENTS.md` §0 / §7 为准；下面是 merchant 要用的路径。

**认证 / 账号**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| POST | `/merchant/auth/setup-password` | 公开，token 是凭据；`{token, password}`；成功不自动登录 |
| POST | `/merchant/auth/login` | 公开；成功写 `session_merchant` Cookie |
| GET | `/merchant/auth/me` | `{id, username, email, role, nickname, avatar_url, shop_id, shop_name, permissions, must_change_password}` |
| POST | `/merchant/auth/logout` | 幂等，清 Cookie |
| PATCH | `/merchant/auth/me` | `{nickname}`；trim 后 2–32 字符；空串 = 清空 |
| POST | `/merchant/auth/avatar` | 原始图片字节，≤5 MB；返回 `{avatar_url}` |
| DELETE | `/merchant/auth/avatar` | 无 body |
| POST | `/merchant/auth/password` | `{old_password, new_password}`；成功清 Cookie、踢全端 |

**店铺**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/shop` | `{id, name, description, address, logo_url, status, created_at, updated_at}` |
| PATCH | `/merchant/shop` | `{description?, address?}`；简介 ≤500 字、地址 ≤255 字；空串 = 清空，缺省 = 不改 |
| POST | `/merchant/shop/logo` | 原始图片字节，≤5 MB；返回 `{logo_url}` |
| DELETE | `/merchant/shop/logo` | 无 body；幂等；成功后 `logo_url` 为空串 |

**订单**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/orders?status=&page=&page_size=` | 本店订单列表：`data:[{id,order_no,status,total_cents,created_at,paid_at}]` + `meta`；`status` = `pending_payment` / `paid` / `shipped` / `cancelled` / `completed` |
| GET | `/merchant/orders/{order_no}` | 本店订单详情：主体 + 收货地址快照（`receiver_*`）+ 物流（`shipping_company` / `tracking_no` / `shipped_at` / `completed_at`）+ `items[]` |
| POST | `/merchant/orders/{order_no}/ship` | `{shipping_company, tracking_no}` → 订单详情；只允许 `paid`；物流公司 2–64 字、单号 4–64 字 |

- 权限：列表 / 详情要 `order.view`，发货要 `order.ship`；店主 `*` 自动通过，已有自建角色组要重新勾选。
- 别家订单与不存在统一 `1006`；重复发货 / 未支付发货也是 `1006`。
- 订单状态流转：`pending_payment → paid → shipped → completed`；`cancelled` 由超时或支付失败产生。

**字典（只读）**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/categories` | 有效 active 类目树，节点带 `is_leaf` |
| GET | `/merchant/categories/{id}/attributes` | 类目参数 + 选项 |
| GET | `/merchant/brands?status=&page=&page_size=` | 只返回 active 品牌 |
| GET | `/merchant/spec-groups` | 规格组 + 规格值 |

**商品**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/products?status=&archived=&forced_off_shelf=&keyword=&page=&page_size=` | 本店商品列表 + 价格区间 / SKU 数 / 封面 / `stock_total` / `stock_state`；`keyword` 匹配商品名 / 副标题 / SKU 编码；`forced_off_shelf=true` 只看被强制下架（不含归档） |
| GET | `/merchant/products/{id}` | 商品详情：图集 / SKU（含 `stock`）/ 参数 / 类目 / 品牌，以及 `forced_off_shelf` / `forced_off_shelf_reason` / `forced_off_shelf_at` / `forced_off_shelf_by` |
| GET | `/stock?skus=A,B,C` | 公开批量库存；`stock:null` = 无记录或 order 不可用；`degraded:true` = order 故障 |
| POST | `/merchant/products/images` | 原始图片字节，≤5 MB；返回 `{image_key, image_url}` |
| POST | `/merchant/products` | 创建商品：图片 + SKU + 参数一个事务；固定 `draft` |
| PATCH | `/merchant/products/{id}` | 名称 / 副标题 / 描述 / 品牌 |
| PATCH | `/merchant/products/{id}/attributes` | 参数整体替换 |
| PUT | `/merchant/products/{id}/images` | 图集整体替换 |
| POST | `/merchant/products/{id}/skus` | 新增 SKU；规格组合创建后不可变 |
| PATCH | `/merchant/skus/{id}` | 改 SKU 编码 / 状态 |
| PATCH | `/merchant/skus/{id}/price` | 改价；划线价 `0` = 清空 |
| PUT | `/merchant/skus/{id}/stock` | `{stock}` 绝对值，0 合法；先经 catalog 校验 SKU 归属 |
| DELETE | `/merchant/skus/{id}` | 至少保留一个 SKU |
| POST | `/merchant/products/{id}/publish` | 上架（幂等，上架前重新校验） |
| POST | `/merchant/products/{id}/off-shelf` | 下架（幂等） |
| POST | `/merchant/products/{id}/archive` | 归档；禁止编辑 / 上下架 / SKU 操作 |
| POST | `/merchant/products/{id}/restore` | 恢复；不自动上架 |

**概览**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/overview` | 登录即可；`{products:{draft,on_sale,off_shelf,archived}, staff:{active,disabled,pending}, roles, forced_off_shelf}` |

- 商品状态计数不含归档；`archived` 单独统计
- 员工计数排除店主；`roles` = owner + 本店自建组
- `forced_off_shelf` 只数未归档、仍带强制下架标记的商品

**员工 / 角色组**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/staff?status=&keyword=&page=&page_size=` | 本店员工列表；`status=pending\|active\|disabled`，`keyword` 匹配用户名 / 邮箱 / 昵称 |
| POST | `/merchant/staff` | `{username, email, password, role_id}`；只能绑本店自建组 |
| PATCH | `/merchant/staff/{id}` | `{role_id}`；换组立即生效 |
| POST | `/merchant/staff/{id}/disable` / `enable` | 停用 / 启用；停用踢旧 session |
| POST | `/merchant/staff/{id}/reset-password` | `{password}`；重置后下次登录强制改密 |
| GET | `/merchant/permissions` | 商户端权限目录（24 条） |
| GET / POST | `/merchant/roles` | 角色组列表 / 建组 |
| PATCH / DELETE | `/merchant/roles/{id}` | 改名 / 改权限 / 删组 |

**审计**

| 方法 | gateway 路径 | 说明 |
|---|---|---|
| GET | `/merchant/audit-logs?action=&actor_id=&target_type=&target_id=&keyword=&from=&to=&from_date=&to_date=&page=&page_size=` | 身份审计，只含本店；返回 `actor_name` / `target_name`（写入时快照，旧记录空串）；`keyword` 匹配操作者名 / 对象名 / `detail`；`detail` 是 JSON 对象 |
| GET | `/merchant/catalog-audit-logs?action=&target_type=&target_id=&keyword=&from=&to=&from_date=&to_date=&page=&page_size=` | 商品审计，只含本店；字段同身份审计；`actor_name` / `target_name` 写入时快照 |
| GET | `/merchant/audit-meta` | 本店审计动作目录：`actions:[{code,label,scope,target_types}]` + `target_types:[{code,label}]`；`scope` = `identity` / `catalog`，前端据此切两个范围 |

- 商品创建 / 编辑 / 图集 / 参数、SKU 新增 / 修改 / 删除、改价、上下架 / 归档 / 恢复已写入 `catalog_audit_logs`；商户端现在可直接查询
- 库存设置目前**没有写审计**；库存审计等 order 域补 `inventory_logs` 后再接
- 商品列表的 `stock_state`：`in_stock` / `out_of_stock` / `unknown`；
  `stock_total` 未知时为 `null`。商户列表统计所有 SKU，公开列表只统计在售 SKU
- 商品详情每个 SKU 的 `stock`：`null` = 没有库存记录或 order 不可用
- 完整动作清单与每个动作的 `detail` 字段见 `../runeshop/docs/catalog-audit.md`
- 时间参数优先用 `from_date` / `to_date`（`YYYY-MM-DD`）：按东八区解释，包含首尾两天；
  不要再把日期拼成 `T00:00:00Z`。`from` / `to` 仍可传带偏移的 RFC3339

- 前端路径统一加 `/api` 前缀：`/api/merchant/...`，Caddy 会剥掉 `/api`
- **设密成功不自动登录**：回到登录页，用新密码登录
- `session_merchant` 是 httpOnly Cookie；JS 不持有 token
- `/me` 是当前商户的唯一真相；登录响应只回 `code:0`
- `permissions`：`owner` 返回 `["*"]`，员工返回真实权限码；前端按权限隐藏入口，服务端仍会拦
- 需要权限的业务接口（商品 / 字典 / 店铺 / 员工 / 角色 / 审计）在
  `must_change_password = true` 时返回 `1008`；`/me`、改密、登出、昵称、头像仍可用

### 5.3 类型

```ts
type MerchantMe = {
  id: string;
  username: string;
  email: string;
  role: "merchant";
  nickname: string;             // 空串 = 未设置
  avatar_url: string;           // 空串 = 未设置
  shop_id: string;
  shop_name: string;
  permissions: string[];        // owner = ["*"]
  must_change_password: boolean;
};
```

- 昵称空串显示 `username`
- `must_change_password = true` 时先走强制改密页；不要去请求业务接口
- 员工 `permissions` 来自角色组，换组后每次 `/me` 都会变

### 5.4 错误码

| code | 含义 | 前端动作 |
|---|---|---|
| 0 | 成功 | —— |
| 1001 | 密码错 / 未激活 | 登录表单提示 |
| 1002 | 未登录 / 失效 / 跨端 / 账号或店铺冻结 | 回登录页 |
| 1003 | 参数不合法 | 表单标红 |
| 1004 | 用户名 / 邮箱 / 角色名被占用 | 表单提示更换 |
| 1005 | 没有这个操作的权限 | 隐藏入口或提示无权限 |
| 1006 | setup token 已用 / 失效，或目标不存在 / 状态已变 | 提示刷新或重新邀请 |
| 1007 | 登录频率限制 | 提示稍后再试 |
| 1008 | 需要先改初始密码 | 跳强制改密页；不要在业务页反复重试 |
| 5000 | 传输层 / 内部错误 | 通用错误 |

## 6. 页面与路由

### `/setup?token=...`（公开）

- 从 URL 读 token：`UrlScheme.url()` + `new URL(...).searchParams.get("token")`
- 两个字段：新密码、确认密码
- 提交 `POST /api/merchant/auth/setup-password`，body `{ token, password }`
- 成功：提示“密码已设置”，跳到 `/login`
- `1006`：提示链接已失效，需要运营重发邀请
- token 是凭据：不要写日志、不要存 Storage、不要放进页面文案

### `/login`

- 用户名 / 密码
- 用户名自动聚焦；回车跳到密码框（`InputRef.focus()`）
- 密码框带可见性切换（`Eye` / `EyeOff`），不改变输入值
- 错误区固定 `min-h-5`，提示出现时布局不跳
- `POST /api/merchant/auth/login`
- 成功后调 `/me`，进 dashboard
- `1001` 表单提示；`1002` 账号不可用；`1007` 频率限制

### `/dashboard`（登录后）

当前只展示：

```text
shop_name / shop_id
username / email
role / permissions
```

下一步接店铺资料编辑（简介 + logo）和商品管理；后端接口已经就绪。

### 认证门

```text
me.loading   → Splash
me.error     → ErrorScreen
me() === null → Login
me() 是商户  → AppShell
```

- `1002` → 回登录页
- 刷新页面仍然登录（Cookie 在）
- 登出失败也清本地状态
- `must_change_password = true` → 强制改密页，不进入 AppShell
- 业务接口收到 `1008` → 同样切到强制改密页，避免在页面里反复报错

### 待接页面（后端已就绪）

| 页面 | 接口 | 优先级 |
|---|---|---|
| 强制改密 | `POST /merchant/auth/password` | 最高（否则员工账号卡死） |
| 账号资料 | `PATCH /merchant/auth/me` + 头像 + 改密 | 高 |
| 店铺资料 | `GET/PATCH /merchant/shop` + `POST /merchant/shop/logo` | 高 |
| 商品列表 | `GET /merchant/products` | 高 |
| 商品创建 / 编辑 | 商品 + 图片 + 参数 + SKU | 主体工作 |
| 员工管理 | `/merchant/staff...` | 中 |
| 角色组 | `/merchant/roles...` + `/merchant/permissions` | 中 |
| 审计日志 | `/merchant/audit-logs` | 低 |
| 订单列表 / 详情 | `GET /merchant/orders...` | 高（后端已就绪） |
| 发货 | `POST /merchant/orders/{order_no}/ship` | 高（后端已就绪） |
| 店铺地址 | `PATCH /merchant/shop {address}` | 中（后端已就绪） |

商品创建前先读字典：类目树 → 类目参数 → 品牌 / 规格组。商品图片必须先调 `POST /merchant/products/images` 拿 `image_key`，再提交商品。

## 7. 目录结构（目标）

```text
merchant/
├── App.tsx                 # 入口：设密/登录/认证门
├── src/
│   ├── api/
│   │   ├── types.ts        # 信封 / MerchantMe / 领域类型
│   │   ├── client.ts       # fetch 封装（从 operator 复制）
│   │   ├── merchant-auth.ts # setup / login / me / logout / 改密 / 资料
│   │   ├── merchant-shop.ts # 店铺资料 + logo
│   │   ├── merchant-catalog.ts # 字典 + 商品 + SKU
│   │   ├── merchant-staff.ts   # 员工 + 角色组
│   │   └── merchant-audit.ts   # 审计日志
│   ├── stores/
│   │   ├── auth.ts         # 全局会话
│   │   └── theme.ts        # 明暗模式（从 operator 复制）
│   ├── router/
│   │   └── routes.ts       # 登录后的 Route
│   ├── layouts/
│   │   └── AppShell.tsx    # 侧栏 / 顶栏 / 路由
│   ├── pages/
│   │   ├── SetupPassword.tsx
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── ChangePassword.tsx  # 强制改密 / 主动改密
│   │   ├── Profile.tsx         # 昵称 / 头像
│   │   ├── Shop.tsx            # 店铺资料 + logo
│   │   ├── Products.tsx        # 商品列表
│   │   ├── ProductEdit.tsx     # 创建 / 编辑 + SKU
│   │   ├── Staff.tsx           # 员工
│   │   ├── Roles.tsx           # 角色组
│   │   └── AuditLogs.tsx       # 审计
│   ├── components/
│   │   ├── Routes.tsx
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   ├── StatusBadge.tsx
│   │   └── catalog/            # 商品表单 / 图片 / SKU 子组件
│   └── utils/
│       └── format.ts       # 纯函数：时间格式化
├── dev/Caddyfile
├── App.test.tsx
├── nsh.json
└── tsconfig.json
```

可以先从 operator 复制这些**通用件**，再改接口和页面：

```text
src/api/client.ts
src/api/types.ts（保留信封，换领域类型）
src/stores/theme.ts
src/utils/format.ts
```

图标不要复制：在 merchant 里装

```bash
nsh add nsh-icon@=0.2.2
nsh add nsh-icon-tabler@=0.2.2
rustup target add wasm32-unknown-unknown
```

然后统一用：

```tsx
import { Icon } from "nsh-icon";
import { Moon } from "nsh-icon-tabler";
```

不要复制 operator 的入驻审核页面和 `merchant-applications` API。

目录职责：

- `utils/` 只放纯函数，不读 signal、不发请求
- `stores/` 只放全局响应式状态（会话 / 主题）
- `assets/` 放静态资源和它们的注册表
- 不建 `common/`：它最后一定会变成杂物间

## 8. 代码约定

- TypeScript 严格模式；API 响应必须有明确类型，不用 `any`。
- 请求层只做「解析 + 抛错」；页面层只做「状态 + 交互」。
- 小函数、卫兵写法；错误不要静默吞掉。
- 组件用函数式 + `signal`；派生值用函数/`computed`。
- 全局只放会话 / 主题；服务器数据用页面级 `resource`。
- **NSH 组件体只跑一次**：顶层条件分支用 `{() => { ... }}` 或 `<If>`，不要直接在 body 里读 signal 后 `if`。
- 页面根容器用 `w-full flex-1`；确认父级是 flex，避免 `flex-1` 不生效。
- 图标只用 `nsh-icon` + `nsh-icon-tabler`，颜色用 `text-*`；不要 emoji、本地 SVG 或 React 图标库。
- 提交信息用中文、动词开头；第一版跑通立刻 commit。

## 9. 已知坑

1. **`localhost` vs `127.0.0.1`**：Caddy site block 只匹配 `localhost`；用 127.0.0.1 会得到空 200。
2. **第二个 Caddy 抢 `:2019`**：merchant 的 Caddyfile 必须 `admin off`。
3. **端口**：operator `8790/5173`，merchant `8791/5174`；不要混。
4. **设密链接指向 5174**：Caddy 必须在 5174 跑，否则邮件链接打不开。
5. **NSH 组件体只跑一次**：认证门用函数子节点。
6. **headless 原生测试没有页面 URL**：相对 `fetch` 不工作；跑 `nsh test --target web`。
7. **多层渐变会 invalid**：用单层 `radial-gradient` 或纯色。
8. **`flex-1` 不总是等于铺满**：页面根用 `w-full`，父级要有 flex。
9. **setup token 是凭据**：不要日志、不要 Storage、不要自动登录。
10. **Cookie 名**：merchant 是 `session_merchant`，不要误用 operator 的 `session_operator`。
11. **nsh dev server 没有 SPA fallback**：直接访问 `/setup`、`/login` 是 404；必须靠 Caddy 的 `rewrite @public /`（query 会保留）。
12. **nsh-icon 版本**：NSH 0.9.0 用 `nsh-icon@=0.2.2` / `nsh-icon-tabler@=0.2.2`；0.2.3 依赖 nsh-core 0.8，会撞两个 nsh-core。`nsh test --target web` 前先 `rustup target add wasm32-unknown-unknown`。
13. **装了带 Rust 的依赖（如 nsh-icon）要重启 `nsh run`**：热更新只重建 `App.tsx`，不会重建 web runtime，页面上图标会缺失；重启后日志应出现 `built the web runtime of ...`。
14. **Select 自定义 trigger 不随 `value` 自动刷新**：在 `Each` 行里用「ID + 当前值」作为 `select` 行的 key，强制重建该行；`text/number` 行不要带值 key，否则每输入一个字符就会重建、失焦。

## 10. 下一步

- [x] `git init` + 提交 NSH 模板（`241edb8`，2026-12-02）
- [x] 复制主题 store / format（`dcc6bff`）
- [x] `api/client.ts` + `types.ts` + `merchant-auth.ts`（`dcc6bff`）
- [x] `SetupPassword` 页（读 token、设密、跳登录）
- [x] `Login` 页 + `/me` 认证门
- [x] 装 `nsh-icon@=0.2.2` / `nsh-icon-tabler@=0.2.2`，替换本地 `Icon.tsx` / `assets/icons` / `icon-set.ts`
- [x] `Dashboard` 店铺资料
- [x] 对齐 operator 登录页交互（autoFocus / 回车跳转 / 密码可见）
- [ ] 手工验收：邮件邀请 → 设密 → 登录 → 登出
- [ ] 第一版跑通后 commit

接后端最新接口（runeshop `ff51313`，2026-12-09）：

- [x] 壳对齐 + Toast / 统一错误文案 / 头像组件
- [x] 强制改密页：`must_change_password = true` / 业务接口 `1008` → 只显示改密
- [x] 账号资料：昵称 / 头像 / 主动改密
- [x] 店铺资料：简介 + logo
- [x] 商品列表（状态 / 归档筛选 / 分页）
- [x] 商品详情（图集 / 参数 / SKU / 强制下架原因）
- [x] 上下架 / 归档 / 恢复
- [x] 商品基础信息 + 图集编辑
- [x] 商品参数编辑
- [x] 商品 SKU 编辑（改价 / 编码 / 状态 / 新增 / 删除）
- [x] 商品创建向导（基础信息 / 图集 / 参数 / SKU / 提交）
- [x] 员工列表 + 建号
- [x] 员工换组 / 停用 / 启用 / 重置密码
- [x] 角色组（列表 / 建组 / 勾权限 / 删组）
- [x] 审计日志（过滤 + 分页）
- [x] 侧栏按 `permissions` 隐藏入口
- [ ] 店铺地址编辑（后端已就绪）
- [ ] 商户订单列表 / 详情（后端已就绪）
- [ ] 商户发货（后端已就绪）

交易域：库存设置 / 查询、商户订单列表 / 详情 / 发货已就绪；售后与分账未做。

## 11. 验收清单

- [ ] 邮件里的 `/setup?token=...` 能打开设密页
- [ ] 设密成功 → 跳登录页；同一 token 再用 → `1006`
- [ ] 商户登录 → 进 dashboard；错误密码 → `1001`；频繁失败 → `1007`
- [ ] 刷新页面仍保持登录
- [ ] 登出 → 回登录页；再访问受保护页 → `1002`
- [ ] 明暗主题切换并持久化
- [ ] `nsh check` 通过
- [ ] `nsh test --target web` 通过
