import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../../api/client";
import { deleteMerchantRole } from "../../api/merchant-roles";
import type { MerchantRole } from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";

export function RoleDeleteDialog(props: {
  role: MerchantRole;
  onClose: () => void;
  onSaved: () => void;
}) {
  const saving = signal(false);
  const error = signal<string | null>(null);

  async function confirm() {
    if (saving()) {
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      await deleteMerchantRole(props.role.id);
      toast.success("角色组已删除");
      props.onSaved();
      props.onClose();
    } catch (failure) {
      error.set(
        apiErrorMessage(failure, "删除角色组失败", {
          1005: "没有管理角色组的权限",
          1006: "受保护的角色组或组内还有员工，不能删除",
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
      widthClass="w-[420px]"
      class="gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <DialogHeader
        title="删除角色组"
        description={`确定删除「${props.role.name}」吗？组内还有员工时不能删除。`}
        closeTestID="role-delete-close"
        disabled={saving()}
        onClose={props.onClose}
      />

      {() =>
        error() === null ? null : (
          <Text class="text-sm text-destructive">{error()}</Text>
        )
      }

      <View class="flex-row justify-end gap-2">
        <Button
          testID="role-delete-cancel"
          onPress={props.onClose}
          disabled={saving()}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="role-delete-confirm"
          onPress={confirm}
          disabled={saving()}
          busy={saving()}
          class="rounded-md bg-destructive px-3 py-2 hover:bg-destructive/90 active:bg-destructive/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-white">
            {saving() ? "删除中…" : "确认删除"}
          </Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
