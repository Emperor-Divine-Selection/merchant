import { Text, View } from "nsh";
import { Button, DataTable, type DataTableColumn } from "nsh/base";

import type { MerchantStaff } from "../../api/types";
import { formatDateTime } from "../../utils/format";
import { staffStatusMeta } from "../../utils/staff";
import { EntityAvatar } from "../EntityAvatar";
import { StatusPill } from "../StatusPill";

const COLUMNS: DataTableColumn[] = [
  { key: "account", title: "员工", width: 280, grow: 1 },
  { key: "role", title: "角色组", width: 160 },
  { key: "status", title: "状态", width: 150 },
  { key: "created_at", title: "创建时间", width: 160 },
  { key: "actions", title: "操作", width: 200 },
];

export function StaffTable(props: {
  rows: MerchantStaff[];
  canManage: boolean;
  onChangeRole: (staff: MerchantStaff) => void;
  onToggleStatus: (staff: MerchantStaff) => void;
  onResetPassword: (staff: MerchantStaff) => void;
}) {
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
        accessibilityLabel="员工列表"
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
          const staff = props.rows[cell.row];

          if (cell.key === "account") {
            return (
              <View class="flex-row items-center gap-3">
                <EntityAvatar
                  name={staff.username}
                  url={staff.avatar_url}
                  circle
                  class="h-9 w-9"
                />
                <View class="min-w-0 flex-1 gap-0.5">
                  <Text class="truncate text-sm text-foreground">
                    {staff.username}
                  </Text>
                  <Text class="truncate text-[10px] text-muted-foreground">
                    {staff.email}
                  </Text>
                </View>
              </View>
            );
          }

          if (cell.key === "role") {
            return (
              <View class="gap-0.5">
                <Text class="text-sm text-foreground">{staff.role_name}</Text>
                <Text class="font-mono text-[10px] text-muted-foreground">
                  {staff.role_code}
                </Text>
              </View>
            );
          }

          if (cell.key === "status") {
            const meta = staffStatusMeta(staff.status);
            return (
              <View class="flex-row flex-wrap items-center gap-1.5">
                <StatusPill tone={meta.tone} label={meta.label} />
                {staff.must_change_password ? (
                  <StatusPill tone="neutral" label="需改密" />
                ) : null}
              </View>
            );
          }

          if (cell.key === "created_at") {
            return (
              <Text class="text-xs text-muted-foreground">
                {formatDateTime(staff.created_at)}
              </Text>
            );
          }

          if (cell.key === "actions") {
            if (staff.role_code === "owner") {
              return (
                <Text class="text-[10px] text-muted-foreground">
                  店主账号
                </Text>
              );
            }
            if (!props.canManage) {
              return <Text class="text-xs text-muted-foreground">—</Text>;
            }

            return (
              <View class="flex-row flex-wrap items-center gap-1">
                <Button
                  testID={`staff-role-${staff.id}`}
                  onPress={() => props.onChangeRole(staff)}
                  class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
                >
                  <Text class="text-[10px] text-muted-foreground">换组</Text>
                </Button>
                <Button
                  testID={`staff-toggle-${staff.id}`}
                  onPress={() => props.onToggleStatus(staff)}
                  class={
                    staff.status === "disabled"
                      ? "rounded border border-primary/30 bg-primary/10 px-1.5 py-1 hover:bg-primary/15 active:bg-primary/20"
                      : "rounded border border-destructive/30 bg-destructive/10 px-1.5 py-1 hover:bg-destructive/15 active:bg-destructive/20"
                  }
                >
                  <Text
                    class={
                      staff.status === "disabled"
                        ? "text-[10px] text-primary"
                        : "text-[10px] text-destructive"
                    }
                  >
                    {staff.status === "disabled" ? "启用" : "停用"}
                  </Text>
                </Button>
                <Button
                  testID={`staff-reset-${staff.id}`}
                  onPress={() => props.onResetPassword(staff)}
                  class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
                >
                  <Text class="text-[10px] text-muted-foreground">
                    重置密码
                  </Text>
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
