import { Scroll, Text, View } from "nsh";

import { auth } from "../stores/auth";

function InfoField(props: { label: string; value: string; mono?: boolean }) {
  return (
    <View class="flex-1 gap-1">
      <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {props.label}
      </Text>
      <Text
        class={
          props.mono
            ? "font-mono text-sm text-foreground"
            : "text-sm text-foreground"
        }
      >
        {props.value || "—"}
      </Text>
    </View>
  );
}

export function Dashboard() {
  const user = auth.currentUser();
  if (user === null) {
    return null;
  }

  return (
    <Scroll class="flex-1">
      <View class="w-full gap-6 p-6">
        <View class="flex-row items-center gap-4 rounded-xl border border-border bg-card p-6">
          <View class="h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Text class="text-lg font-semibold text-primary">
              {user.shop_name.slice(0, 1) || "店"}
            </Text>
          </View>
          <View class="gap-1">
            <Text class="text-xl font-semibold text-foreground">
              {user.shop_name}
            </Text>
            <Text class="font-mono text-xs text-muted-foreground">
              SHOP ID · {user.shop_id}
            </Text>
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
              <InfoField label="角色" value={user.role} mono />
            </View>
          </View>

          <View class="flex-1 gap-4 rounded-xl border border-border bg-card p-5">
            <Text class="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              权限
            </Text>
            {user.permissions.length === 0 ? (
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
