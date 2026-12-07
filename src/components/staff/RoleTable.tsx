import { Text, View } from "nsh";
import { Button, DataTable, type DataTableColumn } from "nsh/base";
import type {
  MerchantPermission,
  MerchantRole,
} from "../../api/types";
import { formatDateTime } from "../../utils/format";
import { StatusPill } from "../StatusPill";

const COLUMNS: DataTableColumn[] = [
  { key: "name", title: "角色组", width: 220, grow: 1 },
  { key: "permissions", title: "权限", width: 360 },
  { key: "type", title: "类型", width: 100 },
  { key: "created_at", title: "创建时间", width: 160 },
  { key: "actions", title: "操作", width: 140 },
];

export function RoleTable(props: {
  rows: MerchantRole[];
  permissions: () => MerchantPermission[];
  canManage: boolean;
  onEdit: (role: MerchantRole) => void;
  onDelete: (role: MerchantRole) => void;
}) {
  function labelOf(code: string): string {
    return (
      props.permissions().find((permission) => permission.code === code)
        ?.label ?? code
    );
  }

  return (
    <View class="min-h-0 flex-1">
      <DataTable
        class="flex-1"
        data={props.rows}
        columns={COLUMNS}
        rowHeight={48}
        headerHeight={40}
        fontSize={13}
        selection={null}
        rowSelectable={false}
        columnSelectable={false}
        cellSelectable={false}
        resizableColumns={false}
        movableColumns={false}
        stripe={false}
        accessibilityLabel="角色组列表"
        classes={{
          root: "rounded-xl border border-border bg-card",
          header: "bg-muted/20",
          headerCell: "px-4",
          row: "border-b border-border",
          rowHover: "bg-muted/40",
          cell: "px-4",
          empty: "min-h-[320px]",
        }}
        renderHeaderCell={(cell) => (
          <Text class="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {cell.title}
          </Text>
        )}
        renderCell={(cell) => {
          const role = props.rows[cell.row];

          if (cell.key === "name") {
            return (
              <Text class="text-sm text-foreground">{role.name}</Text>
            );
          }

          if (cell.key === "permissions") {
            if (role.is_protected || role.permissions.includes("*")) {
              return (
                <View class="flex-row">
                  <StatusPill tone="neutral" label="全部权限" />
                </View>
              );
            }
            if (role.permissions.length === 0) {
              return (
                <Text class="text-xs text-muted-foreground">未分配</Text>
              );
            }
            const shown = role.permissions.slice(0, 3);
            return (
              <View class="flex-row flex-wrap items-center gap-1">
                <Each of={shown} key={(code) => code}>
                  {(code) => (
                    <View class="rounded border border-border bg-background px-1.5 py-0.5">
                      <Text class="text-[10px] text-muted-foreground">
                        {labelOf(code())}
                      </Text>
                    </View>
                  )}
                </Each>
                {() =>
                  role.permissions.length > 3 ? (
                    <Text class="text-[10px] text-muted-foreground">
                      +{role.permissions.length - 3}
                    </Text>
                  ) : null
                }
              </View>
            );
          }

          if (cell.key === "type") {
            return (
              <Text class="text-xs text-muted-foreground">
                {role.is_protected ? "内置" : "自建"}
              </Text>
            );
          }

          if (cell.key === "created_at") {
            return (
              <Text class="text-xs text-muted-foreground">
                {formatDateTime(role.created_at)}
              </Text>
            );
          }

          if (cell.key === "actions") {
            if (role.is_protected || !props.canManage) {
              return (
                <Text class="text-[10px] text-muted-foreground">
                  —
                </Text>
              );
            }
            return (
              <View class="flex-row items-center gap-1">
                <Button
                  testID={`role-edit-${role.id}`}
                  onPress={() => props.onEdit(role)}
                  class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
                >
                  <Text class="text-[10px] text-muted-foreground">编辑</Text>
                </Button>
                <Button
                  testID={`role-delete-${role.id}`}
                  onPress={() => props.onDelete(role)}
                  class="rounded border border-destructive/30 bg-destructive/10 px-1.5 py-1 hover:bg-destructive/15 active:bg-destructive/20"
                >
                  <Text class="text-[10px] text-destructive">删除</Text>
                </Button>
              </View>
            );
          }

          return (
            <Text class="text-sm text-muted-foreground">
              {cell.text || "—"}
            </Text>
          );
        }}
      />
    </View>
  );
}
