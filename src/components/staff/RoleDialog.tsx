import { Scroll, signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";
import { Icon } from "nsh-icon";
import { Check } from "nsh-icon-tabler";

import { ApiError } from "../../api/client";
import {
  createMerchantRole,
  updateMerchantRole,
} from "../../api/merchant-roles";
import type { MerchantPermission, MerchantRole } from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";
import { FormField } from "../forms/FormBits";

function charCount(value: string): number {
  return Array.from(value).length;
}

export function RoleDialog(props: {
  role: MerchantRole | null;
  permissions: () => MerchantPermission[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = props.role !== null;
  const name = signal(props.role?.name ?? "");
  const selected = signal<string[]>(
    props.role?.permissions.filter((code) => code !== "*") ?? [],
  );
  const saving = signal(false);
  const error = signal<string | null>(null);

  function toggle(code: string) {
    selected.update((list) =>
      list.includes(code)
        ? list.filter((item) => item !== code)
        : [...list, code],
    );
    error.set(null);
  }

  function assignable(): string[] {
    return grouped().flatMap((group) =>
      group.items.map((permission) => permission.code),
    );
  }

  function allSelected(): boolean {
    const codes = assignable();
    return (
      codes.length > 0 && codes.every((code) => selected().includes(code))
    );
  }

  function toggleAll() {
    selected.set(allSelected() ? [] : assignable());
    error.set(null);
  }

  function grouped() {
    const groups = new Map<string, MerchantPermission[]>();
    for (const permission of props.permissions()) {
      if (!permission.assignable) {
        continue;
      }
      const list = groups.get(permission.group_name) ?? [];
      list.push(permission);
      groups.set(permission.group_name, list);
    }

    return Array.from(groups, ([groupName, items]) => ({
      groupName,
      items: [...items].sort((a, b) => a.sort_order - b.sort_order),
    }));
  }

  async function save() {
    if (saving()) {
      return;
    }

    const value = name().trim();
    if (charCount(value) < 2 || charCount(value) > 32) {
      error.set("角色组名称长度必须在 2–32 个字符之间");
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      if (editing && props.role !== null) {
        await updateMerchantRole(props.role.id, {
          name: value,
          permissions: selected(),
        });
        toast.success("角色组已更新");
      } else {
        await createMerchantRole({
          name: value,
          permissions: selected(),
        });
        toast.success("角色组已创建");
      }
      props.onSaved();
      props.onClose();
    } catch (failure) {
      error.set(
        apiErrorMessage(failure, "保存角色组失败", {
          1003: "参数不合法，请检查名称和权限",
          1004: "角色组名称已存在，或使用了内置名",
          1005: "没有管理角色组的权限",
          1006: "受保护的角色组不能修改",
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
        title={editing ? "编辑角色组" : "新建角色组"}
        description="勾选该组拥有的商户端权限；员工换组后权限立即生效。"
        closeTestID="role-dialog-close"
        disabled={saving()}
        onClose={props.onClose}
      />

      <FormField label="角色组名称" hint="2–32 个字符">
        <Input
          testID="role-name"
          value={name()}
          onChange={({ value }) => {
            name.set(value);
            error.set(null);
          }}
          maxLength={32}
          placeholder="例如：店员 / 运营"
          class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
        />
      </FormField>

      <View class="gap-2">
        <View class="flex-row items-center justify-between gap-3">
          <Text class="text-xs text-muted-foreground">
            权限 · 已选 {() => selected().length} 项
          </Text>
          <Button
            testID="role-permissions-toggle-all"
            onPress={toggleAll}
            disabled={saving()}
            class="rounded-md border border-border px-2.5 py-1.5 hover:bg-muted active:bg-muted disabled:opacity-40"
          >
            <Text class="text-[11px] text-muted-foreground">
              {() => (allSelected() ? "清空" : "全选")}
            </Text>
          </Button>
        </View>

        <Scroll class="max-h-[360px] rounded-lg bg-muted/20 p-2">
          <View class="gap-3">
            {() =>
              grouped().map((group) => (
                <View class="gap-1">
                  <Text class="px-2 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {group.groupName}
                  </Text>
                  {group.items.map((permission) => (
                    <Button
                      testID={`role-permission-${permission.code}`}
                      onPress={() => toggle(permission.code)}
                      disabled={saving()}
                      accessibilityLabel={`权限：${permission.label}`}
                      class="flex-row items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted active:bg-muted disabled:opacity-40"
                    >
                      <View
                        class={
                          selected().includes(permission.code)
                            ? "h-4 w-4 items-center justify-center rounded border border-primary bg-primary"
                            : "h-4 w-4 items-center justify-center rounded border border-border bg-background"
                        }
                      >
                        {() =>
                          selected().includes(permission.code) ? (
                            <Icon
                              icon={Check}
                              size={11}
                              class="text-primary-foreground"
                            />
                          ) : null
                        }
                      </View>
                      <Text class="text-xs text-foreground">
                        {permission.label}
                      </Text>
                    </Button>
                  ))}
                </View>
              ))
            }
          </View>
        </Scroll>
      </View>

      {() =>
        error() === null ? null : (
          <Text class="text-sm text-destructive">{error()}</Text>
        )
      }

      <View class="flex-row justify-end gap-2">
        <Button
          testID="role-cancel"
          onPress={props.onClose}
          disabled={saving()}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="role-save"
          onPress={save}
          disabled={saving()}
          busy={saving()}
          class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            {saving() ? "保存中…" : editing ? "保存修改" : "创建角色组"}
          </Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
