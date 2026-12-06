# merchant — runeshop 商户端

> 这份文档是 merchant 仓库的 **agent 工作说明 + 局部规格**。
> 后端契约的唯一真相是 `../runeshop/AGENTS.md` 的 §5 / §6 / §7；设计风格与 `../operator/AGENTS.md` 保持一致。
> 最后更新：2026-12-02

## 0. 当前状态

- 2026-12-02：用 `nsh init merchant --template ts` 生成，nsh 0.7.2；已改成真实的设密 / 登录入口。
- 已接商户认证四个接口（setup-password / login / me / logout）；catalog 商品接口还没接。git 已初始化，远端 `origin` 是 GitHub `Emperor-Divine-Selection/merchant`。
- 后端已就绪：identity `:50051`、gateway `:8080`；商户认证、设密、邀请邮件已通（runeshop commit `e134a9d`）。
- 邀请邮件链接是 `http://localhost:5174/setup?token=...`；设密页已实现，Caddy 负责把 `/setup` 内部重写到 `/`。
- 设密页、登录页、`/me` 认证门、Dashboard（店铺资料 + 权限）和侧栏 / NavStack 路由壳已通。
- 下一刀：手工验收（真实邮件邀请 → 设密 → 登录），之后接 catalog 商品管理。

## 1. 定位与边界

**是什么**

- runeshop 的商户中心；第一版只做「设密 → 登录 → 店铺资料」。
- 它是后端契约的可视化探针：让商户认证、Cookie、权限、错误码在界面上真正跑一遍。
- 这是学习项目，主要目标是**学透服务间通信**；前端越薄，后端切片推进越快。

**不是什么**

- 不是运营端 `operator/`，也不是用户商店 `storefront/`。
- 不是入驻申请提交页：`POST /merchant/applications` 是公开接口，属于申请人侧，merchant 中心不做。
- 不碰后端代码；契约以 runeshop 文档为准。
- 不做 SSR / 移动端 / 通用后台框架；先把设密 + 登录跑通。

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

当前 operator 的硬尺寸：

- 侧栏 **232px**；当前 merchant 是 220px，需要对齐。
- 顶栏 **64px**；当前 merchant 是 56px，需要对齐。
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
- 列表里不要出现 UUID；技术 ID 只放详情。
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
- NSH 0.7.2 必须 pin `0.2.2`：0.2.3 依赖 nsh-core 0.8，会和 0.7.2 撞版本。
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

## 3. 技术栈

| 项 | 选择 | 说明 |
|---|---|---|
| 运行时 / 构建 | NSH 0.7.2 | `nsh run` / `nsh build` / `nsh test` / `nsh check` |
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
- 测试账号：没有固定商户号；先通过运营审批，再从 Mailpit（`:8025`）拿设密链接，设密后登录。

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

### 5.2 商户端接口

| 方法 | gateway 路径 | 认证 | 成功 | 常见失败 |
|---|---|---|---|---|
| POST | `/merchant/auth/setup-password` | 公开，token 是凭据 | `code:0` | `1003` 参数、`1006` token 已用/失效 |
| POST | `/merchant/auth/login` | 公开 | `code:0` + `session_merchant` Cookie | `1001` 密码错/未激活、`1002` 冻结、`1007` 频率限制 |
| GET | `/merchant/auth/me` | 登录 | `{id, username, email, role, shop_id, shop_name, permissions}` | `1002` |
| POST | `/merchant/auth/logout` | 登录 | `code:0`，清 Cookie，幂等 | —— |

- 前端路径统一加 `/api` 前缀：`/api/merchant/...`，Caddy 会剥掉 `/api`
- **设密成功不自动登录**：回到登录页，用新密码登录
- `session_merchant` 是 httpOnly Cookie；JS 不持有 token
- `/me` 是当前商户的唯一真相；登录响应只回 `code:0`

### 5.3 类型

```ts
type MerchantMe = {
  id: string;
  username: string;
  email: string;
  role: "merchant";
  shop_id: string;
  shop_name: string;
  permissions: string[];
};
```

### 5.4 错误码

| code | 含义 | 前端动作 |
|---|---|---|
| 0 | 成功 | —— |
| 1001 | 密码错 / 未激活 | 登录表单提示 |
| 1002 | 未登录 / 失效 / 跨端 | 回登录页 |
| 1003 | 参数不合法 | 表单标红 |
| 1006 | setup token 已用 / 失效 | 提示重新发起邀请 |
| 1007 | 登录频率限制 | 提示稍后再试 |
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

第一版只展示：

```text
shop_name / shop_id
username / email
role / permissions
```

不做商品管理；等 catalog 后端跑通再加。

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

## 7. 目录结构（目标）

```text
merchant/
├── App.tsx                 # 入口：设密/登录/认证门
├── src/
│   ├── api/
│   │   ├── types.ts        # 信封 / MerchantMe
│   │   ├── client.ts       # fetch 封装（从 operator 复制）
│   │   └── merchant-auth.ts # setup / login / me / logout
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
│   │   └── Dashboard.tsx
│   ├── components/
│   │   ├── Routes.tsx
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── StatusBadge.tsx # 需要时再加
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
12. **nsh-icon 版本**：NSH 0.7.2 用 `nsh-icon@=0.2.2` / `nsh-icon-tabler@=0.2.2`；0.2.3 依赖 nsh-core 0.8，会撞两个 nsh-core。`nsh test --target web` 前先 `rustup target add wasm32-unknown-unknown`。
13. **装了带 Rust 的依赖（如 nsh-icon）要重启 `nsh run`**：热更新只重建 `App.tsx`，不会重建 web runtime，页面上图标会缺失；重启后日志应出现 `built the web runtime of ...`。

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

## 11. 验收清单

- [ ] 邮件里的 `/setup?token=...` 能打开设密页
- [ ] 设密成功 → 跳登录页；同一 token 再用 → `1006`
- [ ] 商户登录 → 进 dashboard；错误密码 → `1001`；频繁失败 → `1007`
- [ ] 刷新页面仍保持登录
- [ ] 登出 → 回登录页；再访问受保护页 → `1002`
- [ ] 明暗主题切换并持久化
- [ ] `nsh check` 通过
- [ ] `nsh test --target web` 通过
