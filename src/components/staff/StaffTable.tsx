import { Text, View } from "nsh";
import { DataTable, type DataTableColumn } from "nsh/base";

import type { MerchantStaff } from "../../api/types";
import { formatDateTime } from "../../utils/format";
import { staffStatusMeta } from "../../utils/staff";
import { EntityAvatar } from "../EntityAvatar";
import { StatusPill } from "../StatusPill";

const COLUMNS: DataTableColumn[] = [
  { key: "account", title: "员工", width: 320, grow: 1 },
  { key: "role", title: "角色组", width: 180 },
  { key: "status", title: "状态", width: 170 },
  { key: "created_at", title: "创建时间", width: 180 },
];

export function StaffTable(props: {
  rows: MerchantStaff[];
  onOpen: (staff: MerchantStaff) => void;
}) {
  function openRow(row: number) {
    const staff = props.rows[row];
    if (staff !== undefined) {
      props.onOpen(staff);
    }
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
        accessibilityLabel="员工列表"
        classes={{
          root: "rounded-xl border border-border bg-card",
          header: "bg-muted/20",
          headerCell: "px-4",
          row: "cursor-pointer border-b border-border",
          rowHover: "bg-muted/40",
          cell: "px-4",
          empty: "min-h-[320px]",
        }}
        onRowPress={(event) => openRow(event.row)}
        onRowActivate={(event) => openRow(event.row)}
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
              <Text class="text-sm text-foreground">{staff.role_name}</Text>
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
