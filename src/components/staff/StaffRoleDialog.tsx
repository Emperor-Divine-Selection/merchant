import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../../api/client";
import { updateMerchantStaffRole } from "../../api/merchant-staff";
import type { MerchantRole, MerchantStaff } from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";

export function StaffRoleDialog(props: {
  staff: MerchantStaff;
  roles: () => MerchantRole[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const roleId = signal(props.staff.role_id);
  const saving = signal(false);
  const error = signal<string | null>(null);

  const options = () =>
    props.roles().filter((role) => !role.is_protected);

  async function save() {
    if (saving() || roleId() === props.staff.role_id) {
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      await updateMerchantStaffRole(props.staff.id, roleId());
      toast.success("角色组已更新", "新权限立即生效");
      props.onSaved();
      props.onClose();
    } catch (failure) {
      error.set(
        apiErrorMessage(failure, "更新角色组失败", {
          1003: "这个角色组不能绑定",
          1005: "没有修改员工的权限",
          1006: "店主或别的店员工不能操作",
        }),
      );
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      saving.set(false);
    }
  }

  return (
    <ContentDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          props.onClose();
        }
      }}
      closeOnEscape={!saving()}
      closeOnBackdropPress={!saving()}
      widthClass="w-[520px]"
      class="gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <DialogHeader
        title="更换角色组"
        description={`员工：${props.staff.username}。换组后权限立即重新计算。`}
        closeTestID="staff-role-close"
        disabled={saving()}
        onClose={props.onClose}
      />

      {() => {
        const roles = options();
        if (roles.length === 0) {
          return (
            <Text class="text-sm text-destructive">
              没有可绑定的自建角色组
            </Text>
          );
        }

        return (
          <View class="flex-row flex-wrap gap-2">
            {() => {
              const rows = roles.map((role) => ({
                role,
                selected: role.id === roleId(),
              }));

              return (
                <View class="flex-row flex-wrap gap-2">
                  <Each
                    of={rows}
                    key={(row) => `${row.role.id}:${row.selected}`}
                  >
                    {(row) => (
                      <View
                        role="button"
                        testID={`staff-role-choice-${row().role.id}`}
                        accessibilityLabel={`角色组：${row().role.name}`}
                        onPress={() => roleId.set(row().role.id)}
                        class={
                          row().selected
                            ? "rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1.5"
                            : "rounded-md border border-border px-2.5 py-1.5 hover:bg-muted active:bg-muted"
                        }
                      >
                        <Text
                          class={
                            row().selected
                              ? "text-xs text-primary"
                              : "text-xs text-muted-foreground"
                          }
                        >
                          {row().role.name}
                        </Text>
                      </View>
                    )}
                  </Each>
                </View>
              );
            }}
          </View>
        );
      }}

      {() =>
        error() === null ? null : (
          <Text class="text-sm text-destructive">{error()}</Text>
        )
      }

      <View class="flex-row justify-end gap-2">
        <Button
          testID="staff-role-cancel"
          onPress={props.onClose}
          disabled={saving()}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="staff-role-save"
          onPress={save}
          disabled={saving() || roleId() === props.staff.role_id}
          busy={saving()}
          class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            {saving() ? "保存中…" : "保存角色组"}
          </Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
