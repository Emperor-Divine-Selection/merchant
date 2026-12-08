import { resource, Scroll, Text, View } from "nsh";
import { Button } from "nsh/base";

import type { Route } from "../router/routes";
import { fetchMerchantShop } from "../api/merchant-shop";
import { EntityAvatar } from "../components/EntityAvatar";
import { StatusPill } from "../components/StatusPill";
import { auth } from "../stores/auth";
import { roleLabel } from "../utils/merchant";

function InfoField(props: { label: string; value: string }) {
  return (
    <View class="flex-1 gap-1">
      <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {props.label}
      </Text>
      <Text class="text-sm text-foreground">{props.value || "—"}</Text>
    </View>
  );
}

function QuickAction(props: {
  label: string;
  route: Route;
  onNavigate: (route: Route) => void;
}) {
  return (
    <Button
      onPress={() => props.onNavigate(props.route)}
      class="rounded-md border border-border bg-background px-3 py-2 hover:bg-muted active:bg-muted"
    >
      <Text class="text-xs text-foreground">{props.label}</Text>
    </Button>
  );
}

export function Dashboard(props: { onNavigate: (route: Route) => void }) {
  const user = auth.currentUser();
  const shop = resource(() => fetchMerchantShop());
  if (user === null) {
    return null;
  }

  const owner = user.permissions.includes("*");

  function shopStatusMeta():
    | { tone: "success" | "danger" | "neutral"; label: string }
    | null {
    const status = shop()?.status;
    if (status === "active") {
      return { tone: "success", label: "正常" };
    }
    if (status === "frozen") {
      return { tone: "danger", label: "冻结" };
    }
    if (status === "unspecified") {
      return { tone: "neutral", label: "未设置" };
    }
    return null;
  }

  return (
    <Scroll class="flex-1">
      <View class="w-full gap-6 p-6">
        <View class="gap-1">
          <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            merchant / dashboard
          </Text>
          <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
            店铺概览
          </Text>
          <Text class="text-xs text-muted-foreground">
            店铺状态、常用操作和账号权限
          </Text>
        </View>

        <View class="flex-row items-center gap-4 rounded-xl border border-border bg-card p-6">
          <EntityAvatar
            name={shop()?.name ?? user.shop_name}
            url={shop()?.logo_url ?? ""}
            class="h-12 w-12"
            fallbackClass="text-lg"
          />
          <View class="min-w-0 flex-1 gap-1">
            <View class="flex-row items-center gap-2.5">
              <Text class="truncate text-xl font-semibold text-foreground">
                {shop()?.name ?? user.shop_name}
              </Text>
              {() => {
                const meta = shopStatusMeta();
                return meta === null ? null : (
                  <StatusPill tone={meta.tone} label={meta.label} />
                );
              }}
            </View>
            <Text class="truncate text-xs text-muted-foreground">
              {() => {
                const data = shop();
                if (data === undefined) {
                  return shop.loading()
                    ? "正在读取店铺资料…"
                    : "店铺资料暂不可用";
                }
                return data.description || "还没有店铺简介";
              }}
            </Text>
            <Text class="text-xs text-muted-foreground">
              当前账号：{user.username} · {roleLabel(user)}
            </Text>
          </View>
        </View>

        <View class="gap-3 rounded-xl border border-border bg-card p-5">
          <Text class="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            常用操作
          </Text>
          <Text class="text-xs text-muted-foreground">
            不知道从哪开始？先建商品，或到「员工与角色」里添加成员。
          </Text>
          <View class="flex-row flex-wrap gap-2">
            {() =>
              auth.hasPermission("product.create") &&
              auth.hasPermission("product.price.edit") ? (
                <QuickAction
                  label="新建商品"
                  route={{ name: "product-create" }}
                  onNavigate={props.onNavigate}
                />
              ) : null
            }
            {() =>
              auth.hasPermission("product.view") ? (
                <QuickAction
                  label="商品列表"
                  route={{ name: "products" }}
                  onNavigate={props.onNavigate}
                />
              ) : null
            }
            {() =>
              auth.hasPermission("staff.view") ? (
                <QuickAction
                  label="员工与角色"
                  route={{ name: "staff" }}
                  onNavigate={props.onNavigate}
                />
              ) : null
            }
            {() =>
              auth.hasPermission("shop.profile.view") ? (
                <QuickAction
                  label="店铺资料"
                  route={{ name: "shop" }}
                  onNavigate={props.onNavigate}
                />
              ) : null
            }
            {() =>
              auth.hasPermission("audit.view") ? (
                <QuickAction
                  label="审计日志"
                  route={{ name: "audit-logs" }}
                  onNavigate={props.onNavigate}
                />
              ) : null
            }
          </View>
        </View>

        <View class="flex-row gap-6">
          <View class="flex-1 gap-4 rounded-xl border border-border bg-card p-5">
            <Text class="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              账号
            </Text>
            <View class="gap-4">
              <InfoField label="用户名" value={user.username} />
              <InfoField label="邮箱" value={user.email} />
              <InfoField label="角色" value={roleLabel(user)} />
            </View>
          </View>

          <View class="flex-1 gap-4 rounded-xl border border-border bg-card p-5">
            <Text class="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              权限
            </Text>
            {owner ? (
              <View class="flex-row">
                <StatusPill tone="success" label="全部权限" />
              </View>
            ) : user.permissions.length === 0 ? (
              <Text class="text-sm text-muted-foreground">—</Text>
            ) : (
              <View class="flex-row flex-wrap gap-2">
                {user.permissions.map((permission) => (
                  <View class="rounded-md border border-border bg-background px-2 py-1">
                    <Text class="text-xs text-muted-foreground">
                      {permission}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
    </Scroll>
  );
}
