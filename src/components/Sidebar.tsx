import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { Icon } from "nsh-icon";
import { LayoutDashboard, Logout } from "nsh-icon-tabler";

import type { MerchantMe } from "../api/types";
import { EntityAvatar } from "./EntityAvatar";

function displayName(user: MerchantMe): string {
  return user.nickname.trim() || user.username;
}

function roleLabel(user: MerchantMe): string {
  return user.permissions.includes("*") ? "店主" : "员工";
}

export function Sidebar(props: {
  user: MerchantMe;
  signingOut: boolean;
  onHome: () => void;
  onSignOut: () => void;
}) {
  return (
    <View class="w-[232px] shrink-0 flex-col border-r border-border bg-card">
      <View class="h-16 justify-center border-b border-border px-4">
        <View class="gap-0.5">
          <Text class="text-[9px] uppercase tracking-[0.42em] text-muted-foreground">
            runeshop
          </Text>
          <Text class="text-xl font-semibold tracking-[0.2em] text-foreground">
            ARCANA
          </Text>
        </View>
      </View>

      <View class="flex-1 gap-5 p-3">
        <View class="gap-1">
          <Text class="px-2.5 pb-1 text-[10px] tracking-[0.2em] text-muted-foreground">
            店铺
          </Text>
          <View
            role="button"
            accessibilityLabel="店铺概览"
            onPress={props.onHome}
            class="flex-row items-center gap-2.5 rounded-lg bg-muted px-2.5 py-2.5"
          >
            <Icon icon={LayoutDashboard} size={16} class="text-primary" />
            <Text class="text-sm font-medium text-foreground">店铺概览</Text>
          </View>
        </View>
      </View>

      <View class="border-t border-border p-3">
        <View class="flex-row items-center gap-1 rounded-lg px-1.5 py-1.5">
          <View class="flex-1 flex-row items-center gap-2.5 rounded-md px-1 py-0.5">
            <EntityAvatar
              name={displayName(props.user)}
              url={props.user.avatar_url}
              circle
              class="h-8 w-8"
            />

            <View class="flex-1 gap-0.5">
              <Text class="truncate text-xs font-medium text-foreground">
                {displayName(props.user)}
              </Text>
              <Text class="truncate text-[10px] text-muted-foreground">
                {props.signingOut ? "正在退出…" : roleLabel(props.user)}
              </Text>
            </View>
          </View>

          <Button
            testID="sign-out"
            onPress={props.onSignOut}
            disabled={props.signingOut}
            busy={props.signingOut}
            accessibilityLabel="退出登录"
            class="h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent hover:border-border hover:bg-muted active:bg-muted disabled:opacity-40"
          >
            <Icon icon={Logout} size={15} class="text-muted-foreground" />
          </Button>
        </View>
      </View>
    </View>
  );
}
