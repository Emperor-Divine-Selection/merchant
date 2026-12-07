import { computed, effect, resource, signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../api/client";
import {
  listMerchantPermissions,
  listMerchantRoles,
} from "../api/merchant-roles";
import type { MerchantRole } from "../api/types";
import { ListEmpty } from "../components/list/ListEmpty";
import { ListError } from "../components/list/ListError";
import { TableSkeleton } from "../components/list/TableSkeleton";
import { RoleDeleteDialog } from "../components/staff/RoleDeleteDialog";
import { RoleDialog } from "../components/staff/RoleDialog";
import { RoleTable } from "../components/staff/RoleTable";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";

const SKELETON_COLUMNS = [
  { label: "角色组", widthClass: "min-w-0 flex-1", lines: 2 as const },
  { label: "权限", widthClass: "w-[220px]", lines: 2 as const },
  { label: "类型", widthClass: "w-[60px]" },
  { label: "创建时间", widthClass: "w-[140px]" },
  { label: "操作", widthClass: "w-[100px]" },
];

export function Roles() {
  const roles = resource(() => listMerchantRoles());
  const permissions = resource(() => listMerchantPermissions());

  const dialog = signal<"new" | MerchantRole | null>(null);
  const deleting = signal<MerchantRole | null>(null);

  const items = computed(() => roles() ?? []);
  const initialLoading = computed(
    () => roles.loading() && roles() === undefined,
  );
  const canManage = () => auth.hasPermission("staff.role.manage");

  effect(() => {
    const failure = roles.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

  if (!canManage()) {
    return (
      <View class="w-full flex-1 bg-background p-6">
        <ListError
          message="没有管理角色组的权限"
          onRetry={() => auth.refresh()}
        />
      </View>
    );
  }

  return (
    <View class="w-full flex-1 gap-4 bg-background p-6">
      <View class="flex-row items-end justify-between">
        <View class="gap-1">
          <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            店铺 / 员工
          </Text>
          <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
            角色组
          </Text>
          <Text class="text-xs text-muted-foreground">
            {() =>
              initialLoading() ? "正在读取角色组…" : `共 ${items().length} 个角色组`}
          </Text>
        </View>

        <View class="flex-row items-center gap-2">
          <Button
            testID="role-create"
            onPress={() => dialog.set("new")}
            class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
          >
            <Text class="text-xs font-semibold text-primary-foreground">
              新建角色组
            </Text>
          </Button>
          <Button
            onPress={() => roles.refetch()}
            class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
          >
            <Text class="text-xs text-muted-foreground">刷新</Text>
          </Button>
        </View>
      </View>

      {() => {
        if (initialLoading()) {
          return <TableSkeleton columns={SKELETON_COLUMNS} />;
        }

        const failure = roles.error();
        if (failure) {
          return (
            <ListError
              message={apiErrorMessage(failure, "角色组加载失败", {
                1005: "没有管理角色组的权限",
              })}
              onRetry={() => roles.refetch()}
            />
          );
        }

        if (items().length === 0) {
          return (
            <ListEmpty
              title="还没有角色组"
              description="创建角色组后，可以把员工分配到不同权限范围"
            >
              <Button
                testID="role-empty-create"
                onPress={() => dialog.set("new")}
                class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
              >
                <Text class="text-xs font-semibold text-primary-foreground">
                  新建角色组
                </Text>
              </Button>
            </ListEmpty>
          );
        }

        return (
          <RoleTable
            rows={items()}
            permissions={() => permissions() ?? []}
            canManage={canManage()}
            onEdit={(role) => dialog.set(role)}
            onDelete={deleting.set}
          />
        );
      }}

      {() => {
        const target = dialog();
        if (target === null) {
          return null;
        }
        return (
          <RoleDialog
            role={target === "new" ? null : target}
            permissions={() => permissions() ?? []}
            onClose={() => dialog.set(null)}
            onSaved={() => roles.refetch()}
          />
        );
      }}

      {() => {
        const target = deleting();
        if (target === null) {
          return null;
        }
        return (
          <RoleDeleteDialog
            role={target}
            onClose={() => deleting.set(null)}
            onSaved={() => roles.refetch()}
          />
        );
      }}
    </View>
  );
}
