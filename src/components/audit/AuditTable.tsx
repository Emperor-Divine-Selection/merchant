import { Text, View } from "nsh";
import { Button, DataTable, type DataTableColumn } from "nsh/base";

import type { MerchantAuditLog } from "../../api/types";
import {
  auditActionLabel,
  auditTargetLabel,
  shortId,
} from "../../utils/audit";
import { formatDateTime } from "../../utils/format";

const COLUMNS: DataTableColumn[] = [
  { key: "created_at", title: "时间", width: 170 },
  { key: "action", title: "动作", width: 200 },
  { key: "actor", title: "操作者", width: 140 },
  { key: "target", title: "目标", width: 190 },
  { key: "ip", title: "IP", width: 130 },
  { key: "detail", title: "详情", width: 80 },
];

export function AuditTable(props: {
  rows: MerchantAuditLog[];
  selfId: string;
  onOpen: (log: MerchantAuditLog) => void;
}) {
  return (
    <View class="min-h-0 flex-1">
      <DataTable
        class="flex-1"
        data={props.rows}
        columns={COLUMNS}
        rowHeight={56}
        headerHeight={40}
        fontSize={13}
        selection={null}
        rowSelectable={false}
        columnSelectable={false}
        cellSelectable={false}
        resizableColumns={false}
        movableColumns={false}
        stripe={false}
        accessibilityLabel="审计日志"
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
          const log = props.rows[cell.row];

          if (cell.key === "created_at") {
            return (
              <Text class="text-xs text-muted-foreground">
                {formatDateTime(log.created_at)}
              </Text>
            );
          }

          if (cell.key === "action") {
            return (
              <View class="gap-0.5">
                <Text class="text-sm text-foreground">
                  {auditActionLabel(log.action)}
                </Text>
                <Text class="truncate font-mono text-[10px] text-muted-foreground">
                  {log.action}
                </Text>
              </View>
            );
          }

          if (cell.key === "actor") {
            return (
              <Text class="text-xs text-muted-foreground">
                {log.actor_id === props.selfId ? "本人" : shortId(log.actor_id)}
              </Text>
            );
          }

          if (cell.key === "target") {
            return (
              <View class="gap-0.5">
                <Text class="text-xs text-foreground">
                  {auditTargetLabel(log.target_type)}
                </Text>
                <Text class="font-mono text-[10px] text-muted-foreground">
                  {shortId(log.target_id)}
                </Text>
              </View>
            );
          }

          if (cell.key === "ip") {
            return (
              <Text class="font-mono text-xs text-muted-foreground">
                {log.ip || "—"}
              </Text>
            );
          }

          if (cell.key === "detail") {
            return (
              <Button
                testID={`audit-detail-${log.id}`}
                onPress={() => props.onOpen(log)}
                class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
              >
                <Text class="text-[10px] text-muted-foreground">查看</Text>
              </Button>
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
