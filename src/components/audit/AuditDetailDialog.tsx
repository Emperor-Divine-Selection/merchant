import { Scroll, Text, View } from "nsh";

import type { MerchantAuditLog } from "../../api/types";
import {
  auditActionLabel,
  auditDetailEntries,
  auditTargetLabel,
} from "../../utils/audit";
import { formatDateTime } from "../../utils/format";
import { ContentDialog } from "../ContentDialog";
import { DialogCloseButton } from "../DialogCloseButton";
import { DefinitionRow } from "../forms/FormBits";

export function AuditDetailDialog(props: {
  log: MerchantAuditLog;
  onClose: () => void;
}) {
  return (
    <ContentDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          props.onClose();
        }
      }}
      closeOnEscape
      closeOnBackdropPress
      widthClass="w-[720px]"
      class="gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <View class="flex-row items-start justify-between gap-4">
        <View class="gap-1">
          <Text class="text-lg text-foreground">
            {auditActionLabel(props.log.action)}
          </Text>
          <Text class="font-mono text-[10px] text-muted-foreground">
            {props.log.action}
          </Text>
        </View>
        <DialogCloseButton
          testID="audit-detail-close"
          onPress={props.onClose}
        />
      </View>

      <View class="gap-2">
        <DefinitionRow label="时间" value={formatDateTime(props.log.created_at)} />
        <DefinitionRow label="操作者 ID" value={props.log.actor_id} mono />
        <DefinitionRow
          label="目标"
          value={`${auditTargetLabel(props.log.target_type)} · ${props.log.target_id}`}
          mono
        />
        <DefinitionRow label="IP" value={props.log.ip} mono />
        <DefinitionRow label="User-Agent" value={props.log.user_agent} mono />
      </View>

      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          附加详情
        </Text>
        <Scroll class="max-h-[240px] rounded-lg border border-border bg-background/40 p-3">
          {() => {
            const entries = auditDetailEntries(props.log.detail);
            if (entries.length === 0) {
              return (
                <Text class="text-xs text-muted-foreground">
                  这次操作没有附加详情
                </Text>
              );
            }

            return (
              <View class="gap-2">
                {entries.map((entry) => (
                  <View class="flex-row items-start gap-3">
                    <Text class="w-28 shrink-0 text-xs text-muted-foreground">
                      {entry.label}
                    </Text>
                    <Text class="flex-1 font-mono text-[11px] leading-5 text-foreground">
                      {entry.value}
                    </Text>
                  </View>
                ))}
              </View>
            );
          }}
        </Scroll>
      </View>
    </ContentDialog>
  );
}
