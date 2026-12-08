import { signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../../api/client";
import { changeMerchantPassword } from "../../api/merchant-auth";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { passwordChangeProblem } from "../../utils/password";
import { FormRow } from "../forms/FormBits";

export function SecurityPanel() {
  const oldPassword = signal("");
  const newPassword = signal("");
  const confirmPassword = signal("");
  const saving = signal(false);
  const error = signal<string | null>(null);

  async function save() {
    if (saving()) {
      return;
    }

    const oldValue = oldPassword();
    const newValue = newPassword();
    const problem = passwordChangeProblem(
      oldValue,
      newValue,
      confirmPassword(),
    );
    if (problem !== null) {
      error.set(problem);
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      await changeMerchantPassword(oldValue, newValue);
      toast.success("密码已修改", "所有设备已退出登录，请用新密码重新登录");

      try {
        await auth.signOut();
      } catch {
        // signOut 的 finally 已经清掉本地状态
      }
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        error.set("密码已在其他设备修改，请重新登录");
        auth.refresh();
      } else {
        error.set(
          apiErrorMessage(failure, "修改密码失败", {
            1001: "当前密码不正确",
            1003: "新密码不合法，请检查长度和是否与旧密码相同",
            1007: "尝试次数过多，请 15 分钟后再试",
          }),
        );
        if (failure instanceof ApiError && failure.code === 1002) {
          auth.refresh();
        }
      }
    } finally {
      saving.set(false);
    }
  }

  return (
    <View class="gap-6 p-6">
      <View class="gap-0.5">
        <Text class="text-sm font-medium text-foreground">修改密码</Text>
        <Text class="text-[11px] text-muted-foreground">
          修改成功后所有设备会退出登录
        </Text>
      </View>

      <View class="flex-row flex-wrap items-start gap-8">
        <View class="max-w-[520px] flex-1 gap-4" style={{ minWidth: 280 }}>
          <FormRow label="当前密码">
            <Input
              testID="account-old-password"
              value={oldPassword()}
              onChange={({ value }) => oldPassword.set(value)}
              masked
              autoComplete="current-password"
              placeholder="输入当前密码"
              class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormRow>

          <FormRow label="新密码" hint="8–128 个字符">
            <Input
              testID="account-new-password"
              value={newPassword()}
              onChange={({ value }) => newPassword.set(value)}
              masked
              autoComplete="new-password"
              placeholder="输入新密码"
              class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormRow>

          <FormRow label="确认新密码">
            <Input
              testID="account-confirm-password"
              value={confirmPassword()}
              onChange={({ value }) => confirmPassword.set(value)}
              masked
              autoComplete="new-password"
              placeholder="再输入一次新密码"
              class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormRow>

          {() =>
            error() === null ? null : (
              <Text class="text-xs text-destructive">{error()}</Text>
            )
          }
        </View>

        <View class="w-[280px] shrink-0 gap-2">
          <Text class="text-sm font-medium text-foreground">
            修改后会发生什么
          </Text>
          <Text class="text-xs leading-5 text-muted-foreground">
            • 当前登录会话立即失效
          </Text>
          <Text class="text-xs leading-5 text-muted-foreground">
            • 所有设备需要重新登录
          </Text>
          <Text class="text-xs leading-5 text-muted-foreground">
            • 旧密码不能再用于登录
          </Text>
        </View>
      </View>

      <View class="flex-row items-center justify-between border-t border-border pt-4">
        <Text class="text-[11px] text-muted-foreground">
          新密码 8–128 个字符
        </Text>
        <Button
          testID="account-save-password"
          onPress={save}
          disabled={saving()}
          busy={saving()}
          class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            {saving() ? "修改中…" : "修改密码"}
          </Text>
        </Button>
      </View>
    </View>
  );
}
