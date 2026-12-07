import { signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import type { ListMerchantAuditLogsQuery } from "../../api/types";
import { FormField } from "../forms/FormBits";

export function AuditFilters(props: {
  onSearch: (query: ListMerchantAuditLogsQuery) => void;
}) {
  const action = signal("");
  const actorId = signal("");
  const targetType = signal("");
  const targetId = signal("");
  const from = signal("");
  const to = signal("");

  function search() {
    props.onSearch({
      action: action().trim(),
      actor_id: actorId().trim(),
      target_type: targetType().trim(),
      target_id: targetId().trim(),
      from: from().trim(),
      to: to().trim(),
    });
  }

  function clear() {
    action.set("");
    actorId.set("");
    targetType.set("");
    targetId.set("");
    from.set("");
    to.set("");
    props.onSearch({});
  }

  return (
    <View class="gap-3 rounded-xl border border-border bg-card p-4">
      <View class="flex-row flex-wrap items-end gap-3">
        <View class="w-[180px]">
          <FormField label="动作">
            <Input
              testID="audit-action"
              value={action()}
              onChange={({ value }) => action.set(value)}
              onSubmit={search}
              placeholder="merchant.staff.created"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="w-[180px]">
          <FormField label="操作者 ID">
            <Input
              testID="audit-actor"
              value={actorId()}
              onChange={({ value }) => actorId.set(value)}
              onSubmit={search}
              placeholder="UUID"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="w-[160px]">
          <FormField label="目标类型">
            <Input
              testID="audit-target-type"
              value={targetType()}
              onChange={({ value }) => targetType.set(value)}
              onSubmit={search}
              placeholder="merchant_staff"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="w-[180px]">
          <FormField label="目标 ID">
            <Input
              testID="audit-target-id"
              value={targetId()}
              onChange={({ value }) => targetId.set(value)}
              onSubmit={search}
              placeholder="UUID"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="w-[200px]">
          <FormField label="开始时间（RFC3339）">
            <Input
              testID="audit-from"
              value={from()}
              onChange={({ value }) => from.set(value)}
              onSubmit={search}
              placeholder="2026-12-01T00:00:00Z"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="w-[200px]">
          <FormField label="结束时间（RFC3339）">
            <Input
              testID="audit-to"
              value={to()}
              onChange={({ value }) => to.set(value)}
              onSubmit={search}
              placeholder="2026-12-31T23:59:59Z"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <Button
          testID="audit-search"
          onPress={search}
          class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            查询
          </Text>
        </Button>
        <Button
          testID="audit-clear"
          onPress={clear}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
        >
          <Text class="text-xs text-muted-foreground">清空</Text>
        </Button>
      </View>
    </View>
  );
}
