import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { Icon } from "nsh-icon";
import { X } from "nsh-icon-tabler";

import type { MerchantStaff } from "../../api/types";
import { formatDateTime } from "../../utils/format";
import { staffStatusMeta } from "../../utils/staff";
import { ContentDialog } from "../ContentDialog";
import { EntityAvatar } from "../EntityAvatar";
import { DetailField } from "../forms/FormBits";
import { StatusPill } from "../StatusPill";

export function StaffDetailDialog(props: {
  staff: MerchantStaff;
  canManage: boolean;
  onChangeRole: () => void;
  onToggleStatus: () => void;
  onResetPassword: () => void;
  onClose: () => void;
}) {
  const meta = staffStatusMeta(props.staff.status);
  const isOwner = () => props.staff.role_code === "owner";

  return (
    <ContentDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          props.onClose();
        }
      }}
      widthClass="w-[720px]"
      class="flex-col gap-0 overflow-hidden rounded-2xl border border-border bg-card"
    >
      <View class="flex-row items-start justify-between gap-4 border-b border-border px-6 py-5">
        <View class="flex-row items-center gap-4">
          <EntityAvatar
            name={props.staff.username}
            url={props.staff.avatar_url}
            circle
            class="h-14 w-14"
            fallbackClass="text-lg"
          />
          <View class="min-w-0 gap-1.5">
            <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              员工详情
            </Text>
            <View class="flex-row items-center gap-2.5">
              <Text class="truncate text-xl font-semibold text-foreground">
                {props.staff.username}
              </Text>
              <StatusPill tone={meta.tone} label={meta.label} />
              {props.staff.must_change_password ? (
                <StatusPill tone="neutral" label="需改密" />
              ) : null}
            </View>
            <Text class="truncate text-[11px] text-muted-foreground">
              {props.staff.email}
            </Text>
          </View>
        </View>

        <Button
          testID="staff-detail-close"
          onPress={props.onClose}
          accessibilityLabel="关闭员工详情"
          class="h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent hover:border-border hover:bg-muted active:bg-muted"
        >
          <Icon icon={X} size={16} class="text-muted-foreground" />
        </Button>
      </View>

      <View class="gap-4 p-6">
        <View class="rounded-xl border border-border bg-background/40 p-5">
          <View class="flex-row items-stretch gap-5">
            <View class="flex-1 gap-3">
              <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                账号信息
              </Text>
              <DetailField label="用户名" value={props.staff.username} />
              <DetailField label="邮箱" value={props.staff.email} />
              <DetailField
                label="角色组"
                value={props.staff.role_name}
              />
              <DetailField
                label="员工 ID"
                value={props.staff.id}
                mono
              />
            </View>

            <View class="w-px bg-border" />

            <View class="flex-1 gap-3">
              <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                系统信息
              </Text>
              <View class="gap-1">
                <Text class="text-[10px] tracking-[0.08em] text-muted-foreground">
                  状态
                </Text>
                <View class="flex-row flex-wrap items-center gap-1.5">
                  <StatusPill tone={meta.tone} label={meta.label} />
                  {props.staff.must_change_password ? (
                    <StatusPill tone="neutral" label="需改密" />
                  ) : null}
                </View>
              </View>
              <DetailField
                label="创建时间"
                value={formatDateTime(props.staff.created_at)}
              />
              <DetailField
                label="更新时间"
                value={formatDateTime(props.staff.updated_at)}
              />
            </View>
          </View>
        </View>

        <Text class="text-xs leading-5 text-muted-foreground">
          {() =>
            isOwner()
              ? "店主账号不能换组、停用或重置密码。"
              : "换组、停用和重置密码会立即影响该员工的登录与权限。"
          }
        </Text>
      </View>

      <View class="flex-row items-center justify-between gap-3 border-t border-border px-6 py-4">
        <Text class="text-xs text-muted-foreground">
          {() => {
            if (isOwner()) {
              return "店主账号只读";
            }
            return props.canManage ? "员工操作" : "当前账号没有管理员工的权限";
          }}
        </Text>

        {() => {
          if (isOwner() || !props.canManage) {
            return null;
          }

          return (
            <View class="flex-row gap-2">
              <Button
                testID="staff-detail-role"
                onPress={props.onChangeRole}
                class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
              >
                <Text class="text-xs text-foreground">换角色组</Text>
              </Button>
              <Button
                testID="staff-detail-reset"
                onPress={props.onResetPassword}
                class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
              >
                <Text class="text-xs text-foreground">重置密码</Text>
              </Button>
              <Button
                testID="staff-detail-toggle"
                onPress={props.onToggleStatus}
                class={
                  props.staff.status === "disabled"
                    ? "rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
                    : "rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 hover:bg-destructive/15 active:bg-destructive/20"
                }
              >
                <Text
                  class={
                    props.staff.status === "disabled"
                      ? "text-xs font-semibold text-primary-foreground"
                      : "text-xs text-destructive"
                  }
                >
                  {props.staff.status === "disabled" ? "启用账号" : "停用账号"}
                </Text>
              </Button>
            </View>
          );
        }}
      </View>
    </ContentDialog>
  );
}
