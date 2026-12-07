import { signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../../api/client";
import { resetMerchantStaffPassword } from "../../api/merchant-staff";
import type { MerchantStaff } from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";
import { FormField } from "../forms/FormBits";

function charCount(value: string): number {
  return Array.from(value).length;
}

export function StaffPasswordDialog(props: {
  staff: MerchantStaff;
  onClose: () => void;
  onSaved: () => void;
}) {
  const password = signal("");
  const confirmPassword = signal("");
  const saving = signal(false);
  const error = signal<string | null>(null);

  async function save() {
    if (saving()) {
      return;
    }

    const value = password();
    if (charCount(value) < 8 || charCount(value) > 128) {
      error.set("新密码需要 8–128 个字符");
      return;
    }
    if (value !== confirmPassword()) {
      error.set("两次输入的密码不一致");
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      await resetMerchantStaffPassword(props.staff.id, value);
      toast.success("密码已重置", "员工下次登录需要修改密码");
      props.onSaved();
      props.onClose();
    } catch (failure) {
      error.set(
        apiErrorMessage(failure, "重置密码失败", {
          1003: "新密码不符合要求",
          1005: "没有重置密码的权限",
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
        title="重置员工密码"
        description={`员工：${props.staff.username}。重置后旧会话失效，下次登录需要修改密码。`}
        closeTestID="staff-password-close"
        disabled={saving()}
        onClose={props.onClose}
      />

      <View class="gap-4">
        <FormField label="新密码" hint="8–128 个字符">
          <Input
            testID="staff-reset-password"
            value={password()}
            onChange={({ value }) => password.set(value)}
            masked
            placeholder="输入新密码"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="确认新密码">
          <Input
            testID="staff-reset-confirm"
            value={confirmPassword()}
            onChange={({ value }) => confirmPassword.set(value)}
            masked
            placeholder="再输入一次"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>
      </View>

      {() =>
        error() === null ? null : (
          <Text class="text-sm text-destructive">{error()}</Text>
        )
      }

      <View class="flex-row justify-end gap-2">
        <Button
          testID="staff-reset-cancel"
          onPress={props.onClose}
          disabled={saving()}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="staff-reset-save"
          onPress={save}
          disabled={saving()}
          busy={saving()}
          class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            {saving() ? "重置中…" : "确认重置"}
          </Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
