import { signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../../api/client";
import { createMerchantStaff } from "../../api/merchant-staff";
import type { MerchantRole, MerchantStaff } from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";
import { FormField } from "../forms/FormBits";

function charCount(value: string): number {
  return Array.from(value).length;
}

export function CreateStaffDialog(props: {
  roles: () => MerchantRole[];
  onClose: () => void;
  onCreated: (staff: MerchantStaff) => void;
}) {
  const username = signal("");
  const email = signal("");
  const password = signal("");
  const confirmPassword = signal("");
  const roleId = signal("");
  const saving = signal(false);
  const error = signal<string | null>(null);

  const assignableRoles = () => props.roles().filter((role) => !role.is_protected);

  async function submit() {
    if (saving()) {
      return;
    }

    const name = username().trim();
    const mail = email().trim();
    const value = password();

    if (!name || !mail) {
      error.set("请填写用户名和邮箱");
      return;
    }
    if (charCount(value) < 8 || charCount(value) > 128) {
      error.set("初始密码需要 8–128 个字符");
      return;
    }
    if (value !== confirmPassword()) {
      error.set("两次输入的密码不一致");
      return;
    }
    if (roleId() === "") {
      error.set("请选择角色组");
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      const created = await createMerchantStaff({
        username: name,
        email: mail,
        password: value,
        role_id: roleId(),
      });
      toast.success("员工已创建", "首次登录需要修改密码");
      props.onCreated(created);
      props.onClose();
    } catch (failure) {
      error.set(
        apiErrorMessage(failure, "创建员工失败，请稍后重试", {
          1003: "员工资料不合法，请检查用户名、邮箱和角色组",
          1004: "用户名或邮箱已被占用",
          1005: "没有创建员工的权限",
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
        title="新建员工"
        description="直接创建账号并设置初始密码；员工首次登录需要修改密码。"
        closeTestID="staff-create-close"
        disabled={saving()}
        onClose={props.onClose}
      />

      <View class="gap-4">
        <FormField label="用户名">
          <Input
            testID="staff-create-username"
            value={username()}
            onChange={({ value }) => username.set(value)}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="登录用户名"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="邮箱">
          <Input
            testID="staff-create-email"
            value={email()}
            onChange={({ value }) => email.set(value)}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="员工邮箱"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="初始密码" hint="8–128 个字符">
          <Input
            testID="staff-create-password"
            value={password()}
            onChange={({ value }) => password.set(value)}
            masked
            placeholder="输入初始密码"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="确认密码">
          <Input
            testID="staff-create-confirm"
            value={confirmPassword()}
            onChange={({ value }) => confirmPassword.set(value)}
            masked
            placeholder="再输入一次"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="角色组" hint="只能绑定自建角色组">
          {() => {
            const roles = assignableRoles();
            if (roles.length === 0) {
              return (
                <Text class="text-xs text-destructive">
                  还没有可绑定的角色组，请先创建角色组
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
                            testID={`staff-create-role-${row().role.id}`}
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
        </FormField>
      </View>

      {() =>
        error() === null ? null : (
          <Text class="text-sm text-destructive">{error()}</Text>
        )
      }

      <View class="flex-row justify-end gap-2">
        <Button
          testID="staff-create-cancel"
          onPress={props.onClose}
          disabled={saving()}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="staff-create-submit"
          onPress={submit}
          disabled={saving()}
          busy={saving()}
          class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            {saving() ? "创建中…" : "创建员工"}
          </Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
