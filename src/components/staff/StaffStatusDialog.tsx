import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../../api/client";
import {
  disableMerchantStaff,
  enableMerchantStaff,
} from "../../api/merchant-staff";
import type { MerchantStaff } from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";

export function StaffStatusDialog(props: {
  staff: MerchantStaff;
  nextStatus: "active" | "disabled";
  onClose: () => void;
  onSaved: () => void;
}) {
  const saving = signal(false);
  const error = signal<string | null>(null);
  const disabling = () => props.nextStatus === "disabled";

  async function confirm() {
    if (saving()) {
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      if (disabling()) {
        await disableMerchantStaff(props.staff.id);
        toast.success("员工已停用", "旧登录会话已失效");
      } else {
        await enableMerchantStaff(props.staff.id);
        toast.success("员工已启用");
      }
      props.onSaved();
      props.onClose();
    } catch (failure) {
      error.set(
        apiErrorMessage(failure, "操作失败，请稍后重试", {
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
      widthClass="w-[420px]"
      class="gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <DialogHeader
        title={disabling() ? "停用员工" : "启用员工"}
        description={
          disabling()
            ? `停用「${props.staff.username}」后，该员工会立即退出登录，不能继续使用员工账号。`
            : `启用「${props.staff.username}」后，员工可以重新登录。`
        }
        closeTestID="staff-status-close"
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
          testID="staff-status-cancel"
          onPress={props.onClose}
          disabled={saving()}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="staff-status-confirm"
          onPress={confirm}
          disabled={saving()}
          busy={saving()}
          class={
            disabling()
              ? "rounded-md bg-destructive px-3 py-2 hover:bg-destructive/90 active:bg-destructive/90 disabled:opacity-40"
              : "rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
          }
        >
          <Text
            class={
              disabling()
                ? "text-xs font-semibold text-white"
                : "text-xs font-semibold text-primary-foreground"
            }
          >
            {saving() ? "处理中…" : disabling() ? "确认停用" : "确认启用"}
          </Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
