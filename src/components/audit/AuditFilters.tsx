import { signal, Text, View } from "nsh";
import { Button, Input, Select } from "nsh/base";

import type { ListMerchantAuditLogsQuery } from "../../api/types";
import {
  auditActionLabel,
  auditActionOptions,
  auditTargetOptions,
} from "../../utils/audit";
import { FormField } from "../forms/FormBits";

function dayStart(value: string): string {
  if (value === "") {
    return "";
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00Z`
    : value;
}

function dayEnd(value: string): string {
  if (value === "") {
    return "";
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T23:59:59Z`
    : value;
}

export function AuditFilters(props: {
  onSearch: (query: ListMerchantAuditLogsQuery) => void;
}) {
  const action = signal("");
  const targetType = signal("");
  const from = signal("");
  const to = signal("");

  function search() {
    props.onSearch({
      action: action(),
      target_type: targetType(),
      from: dayStart(from().trim()),
      to: dayEnd(to().trim()),
    });
  }

  function clear() {
    action.set("");
    targetType.set("");
    from.set("");
    to.set("");
    props.onSearch({});
  }

  const actionItems = () => [
    { value: "", title: "全部动作" },
    ...auditActionOptions(),
  ];

  const targetItems = () => [
    { value: "", title: "全部目标" },
    ...auditTargetOptions(),
  ];

  return (
    <View class="gap-3 rounded-xl border border-border bg-card p-4">
      <View class="flex-row flex-wrap items-end gap-3">
        <View class="w-[220px]">
          <FormField label="动作">
            {() => {
              const current = action();
              return (
                <Each of={[current]} key={(value) => value}>
                  {(value) => (
                    <Select
                      testID="audit-action"
                      value={value()}
                      items={actionItems()}
                      onChange={({ value: next }) =>
                        action.set(next ?? "")
                      }
                      popupClass="w-[280px] rounded-lg border border-border bg-popover p-1 shadow-lg"
                      listClass="gap-0.5"
                      itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
                      trigger={
                        <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2">
                          <Text class="text-xs text-foreground">
                            {value() === ""
                              ? "全部动作"
                              : auditActionLabel(value())}
                          </Text>
                          <Text class="text-[10px] text-muted-foreground">
                            ▾
                          </Text>
                        </View>
                      }
                    />
                  )}
                </Each>
              );
            }}
          </FormField>
        </View>

        <View class="w-[160px]">
          <FormField label="目标">
            {() => {
              const current = targetType();
              return (
                <Each of={[current]} key={(value) => value}>
                  {(value) => (
                    <Select
                      testID="audit-target-type"
                      value={value()}
                      items={targetItems()}
                      onChange={({ value: next }) =>
                        targetType.set(next ?? "")
                      }
                      popupClass="w-[200px] rounded-lg border border-border bg-popover p-1 shadow-lg"
                      listClass="gap-0.5"
                      itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
                      trigger={
                        <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2">
                          <Text class="text-xs text-foreground">
                            {value() === ""
                              ? "全部目标"
                              : (auditTargetOptions().find(
                                  (item) => item.value === value(),
                                )?.title ?? "全部目标")}
                          </Text>
                          <Text class="text-[10px] text-muted-foreground">
                            ▾
                          </Text>
                        </View>
                      }
                    />
                  )}
                </Each>
              );
            }}
          </FormField>
        </View>

        <View class="w-[180px]">
          <FormField label="开始日期" hint="按 UTC">
            <Input
              testID="audit-from"
              value={from()}
              onChange={({ value }) => from.set(value)}
              onSubmit={search}
              placeholder="YYYY-MM-DD"
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="w-[180px]">
          <FormField label="结束日期" hint="按 UTC">
            <Input
              testID="audit-to"
              value={to()}
              onChange={({ value }) => to.set(value)}
              onSubmit={search}
              placeholder="YYYY-MM-DD"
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
      <Text class="text-[10px] text-muted-foreground">
        日期可只填 YYYY-MM-DD；留空表示不限。
      </Text>
    </View>
  );
}
