import { Scroll, Text, View } from "nsh";
import { Button } from "nsh/base";

import type { MerchantAuditLog } from "../../api/types";
import {
  auditActionLabel,
  auditTargetLabel,
} from "../../utils/audit";
import { formatDateTime } from "../../utils/format";
import { ContentDialog } from "../ContentDialog";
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
      widthClass="w-[620px]"
      class="gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <View class="gap-1">
        <Text class="text-lg text-foreground">
          {auditActionLabel(props.log.action)}
        </Text>
        <Text class="font-mono text-[10px] text-muted-foreground">
          {props.log.action}
        </Text>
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
          detail
        </Text>
        <Scroll class="max-h-[240px] rounded-lg border border-border bg-background/40 p-3">
          <Text class="font-mono text-[11px] leading-5 text-muted-foreground">
            {JSON.stringify(props.log.detail, null, 2)}
          </Text>
        </Scroll>
      </View>

      <View class="flex-row justify-end">
        <Button
          testID="audit-detail-close"
          onPress={props.onClose}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
        >
          <Text class="text-xs text-muted-foreground">关闭</Text>
        </Button>
      </View>
    </ContentDialog>
  );
}
