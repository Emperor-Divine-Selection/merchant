import { Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import type { MerchantAuditRow } from "../../utils/audit";
import { auditDetailEntries, auditScopeLabel } from "../../utils/audit";
import { formatDateTime } from "../../utils/format";
import { ContentDialog } from "../ContentDialog";
import { DialogCloseButton } from "../DialogCloseButton";
import { DetailField } from "../forms/FormBits";

export function AuditDetailDialog(props: {
  log: MerchantAuditRow;
  actionLabel: (code: string) => string;
  targetLabel: (code: string) => string;
  onClose: () => void;
}) {
  const technical = signal(false);
  const actor = () => props.log.actorName || "未知操作者";
  const target = () => {
    const label = props.targetLabel(props.log.targetType);
    return props.log.targetName
      ? `${label} · ${props.log.targetName}`
      : label;
  };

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
          <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            审计详情
          </Text>
          <Text class="text-lg text-foreground">
            {props.actionLabel(props.log.action)}
          </Text>
          <Text class="text-[11px] text-muted-foreground">
            {formatDateTime(props.log.createdAt)} · {actor()}
          </Text>
        </View>
        <DialogCloseButton
          testID="audit-detail-close"
          onPress={props.onClose}
        />
      </View>

      <View class="rounded-xl border border-border bg-background/40 p-5">
        <View class="flex-row items-stretch gap-5">
          <View class="flex-1 gap-3">
            <DetailField label="操作者" value={actor()} />
            <DetailField
              label="操作"
              value={props.actionLabel(props.log.action)}
            />
            <DetailField label="对象" value={target()} />
            <DetailField label="IP" value={props.log.ip} mono />
          </View>

          <View class="w-px bg-border" />

          <View class="flex-1 gap-3">
            <DetailField
              label="时间"
              value={formatDateTime(props.log.createdAt)}
            />
            <DetailField label="范围" value={auditScopeLabel(props.log.scope)} />
          </View>
        </View>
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
                    <Text class="flex-1 text-sm leading-5 text-foreground">
                      {entry.value}
                    </Text>
                  </View>
                ))}
              </View>
            );
          }}
        </Scroll>
      </View>

      <View class="gap-2">
        <View class="flex-row items-center justify-between gap-3">
          <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            技术信息
          </Text>
          <Button
            testID="audit-detail-technical"
            onPress={() => technical.update((value) => !value)}
            class="rounded-md border border-border px-2.5 py-1.5 hover:bg-muted active:bg-muted"
          >
            <Text class="text-[10px] text-muted-foreground">
              {() => (technical() ? "收起" : "展开")}
            </Text>
          </Button>
        </View>

        {() =>
          technical() ? (
            <View class="gap-2.5 rounded-lg border border-border bg-background/40 p-3">
              <DetailField label="操作码" value={props.log.action} mono />
              <DetailField
                label="操作者 ID"
                value={props.log.actorId}
                mono
              />
              <DetailField
                label="对象 ID"
                value={props.log.targetId}
                mono
              />
              <DetailField
                label="User-Agent"
                value={props.log.userAgent}
                mono
              />
            </View>
          ) : (
            <Text class="text-xs text-muted-foreground">
              排障时展开；日常审计不需要看这些字段。
            </Text>
          )
        }
      </View>
    </ContentDialog>
  );
}
