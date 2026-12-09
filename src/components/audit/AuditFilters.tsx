import { effect, signal, Text, type JSX, View } from "nsh";
import {
  Button,
  DatePicker,
  Input,
  Select,
  type CalendarEntry,
  type DatePickerValue,
  type DateRangePreset,
} from "nsh/base";
import { Icon } from "nsh-icon";
import {
  CalendarEvent,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "nsh-icon-tabler";

import type {
  ListMerchantAuditLogsQuery,
  MerchantAuditActionMeta,
  MerchantAuditTargetTypeMeta,
} from "../../api/types";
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

const WEEKDAY_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

function localIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localIsoDate(date);
}

function datePresets(): DateRangePreset[] {
  const today = localIsoDate(new Date());
  return [
    { label: "今天", value: [today, today] },
    { label: "最近 7 天", value: [daysAgo(6), today] },
    { label: "最近 30 天", value: [daysAgo(29), today] },
  ];
}

function renderCalendarItem(entry: CalendarEntry): JSX.Element {
  if (entry.kind === "previous") {
    return (
      <Icon icon={ChevronLeft} size={14} class="text-muted-foreground" />
    );
  }
  if (entry.kind === "next") {
    return (
      <Icon icon={ChevronRight} size={14} class="text-muted-foreground" />
    );
  }
  if (entry.kind === "weekday") {
    return (
      <Text class="text-[10px] font-medium text-muted-foreground">
        {WEEKDAY_LABELS[entry.value] ?? ""}
      </Text>
    );
  }
  if (entry.kind === "monthToggle" || entry.kind === "month") {
    return <Text class="text-xs font-medium">{entry.month || entry.value} 月</Text>;
  }
  if (entry.kind === "yearToggle" || entry.kind === "year") {
    return <Text class="text-xs font-medium">{entry.value}</Text>;
  }
  return <Text class="text-xs">{entry.value}</Text>;
}

export function AuditFilters(props: {
  scope: () => string;
  actions: () => MerchantAuditActionMeta[];
  targetTypes: () => MerchantAuditTargetTypeMeta[];
  onSearch: (query: ListMerchantAuditLogsQuery) => void;
}) {
  const keyword = signal("");
  const action = signal("");
  const targetType = signal("");
  const from = signal("");
  const to = signal("");

  effect(() => {
    props.scope();
    keyword.set("");
    action.set("");
    targetType.set("");
    from.set("");
    to.set("");
  });

  function showDate(value: string): string {
    return value ? value.replaceAll("-", "/") : "";
  }

  function dateValue(): DatePickerValue {
    if (!from() && !to()) {
      return null;
    }
    return [from() || null, to() || null];
  }

  function dateLabel(): string {
    if (from() && to()) {
      return `${showDate(from())} – ${showDate(to())}`;
    }
    if (from()) {
      return `${showDate(from())} – 选择结束`;
    }
    if (to()) {
      return `选择开始 – ${showDate(to())}`;
    }
    return "全部时间";
  }

  function changeDate(value: DatePickerValue) {
    if (Array.isArray(value)) {
      from.set(value[0] ?? "");
      to.set(value[1] ?? "");
      return;
    }
    if (typeof value === "string") {
      from.set(value);
      to.set("");
      return;
    }
    from.set("");
    to.set("");
  }

  function search() {
    props.onSearch({
      keyword: keyword().trim(),
      action: action(),
      target_type: targetType(),
      from: dayStart(from().trim()),
      to: dayEnd(to().trim()),
    });
  }

  function clear() {
    keyword.set("");
    action.set("");
    targetType.set("");
    from.set("");
    to.set("");
    props.onSearch({});
  }

  const actionItems = () => [
    { value: "", title: "全部动作" },
    ...props.actions().map((item) => ({
      value: item.code,
      title: item.label,
    })),
  ];

  const targetItems = () => [
    { value: "", title: "全部目标" },
    ...props.targetTypes().map((item) => ({
      value: item.code,
      title: item.label,
    })),
  ];

  const actionText = () =>
    action() === ""
      ? "全部动作"
      : (props.actions().find((item) => item.code === action())?.label ??
        action());

  const targetText = () =>
    targetType() === ""
      ? "全部目标"
      : (props.targetTypes().find((item) => item.code === targetType())
          ?.label ?? targetType());

  return (
    <View class="gap-3 rounded-xl border border-border bg-card p-4">
      <View class="flex-row flex-wrap items-end gap-3">
        <View class="flex-1" style={{ minWidth: 220 }}>
          <FormField label="搜索">
            <Input
              testID="audit-keyword"
              value={keyword()}
              onChange={({ value }) => keyword.set(value)}
              onSubmit={search}
              placeholder="操作者 / 对象名称"
              maxLength={80}
              class="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        </View>

        <View class="flex-1" style={{ minWidth: 160 }}>
          <FormField label="动作">
            {() => {
              return (
                <Select
                  testID="audit-action"
                  value={action()}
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
                        {actionText()}
                      </Text>
                      <Text class="text-[10px] text-muted-foreground">
                        ▾
                      </Text>
                    </View>
                  }
                />
              );
            }}
          </FormField>
        </View>

        <View class="flex-1" style={{ minWidth: 160 }}>
          <FormField label="目标">
            {() => {
              return (
                <Select
                  testID="audit-target-type"
                  value={targetType()}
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
                        {targetText()}
                      </Text>
                      <Text class="text-[10px] text-muted-foreground">
                        ▾
                      </Text>
                    </View>
                  }
                />
              );
            }}
          </FormField>
        </View>

        <View class="flex-1" style={{ minWidth: 240 }}>
          <FormField label="日期范围" hint="含当天">
            <DatePicker
              testID="audit-date"
              range
              numberOfMonths={1}
              firstDayOfWeek={1}
              value={dateValue()}
              onChange={({ value }) => changeDate(value)}
              dateFormat="%Y/%m/%d"
              previousAccessibilityLabel="上个月"
              nextAccessibilityLabel="下个月"
              presets={datePresets()}
              popupClass="w-[430px] rounded-xl border border-border bg-popover p-3 shadow-2xl transition-opacity duration-150 ease-out"
              popupStartingClass="opacity-0"
              popupEndingClass="opacity-0"
              contentClass="flex-row items-start gap-4"
              presetsClass="w-24 shrink-0 gap-1 border-r border-border pr-3"
              presetClass="rounded-md px-2.5 py-2 text-left text-xs text-muted-foreground hover:bg-muted active:bg-muted"
              calendarClass="min-w-0 flex-1 gap-2"
              headerClass="h-9 flex-row items-center justify-between gap-1 border-b border-border pb-2"
              bodyClass="gap-0.5"
              monthClass="gap-0.5"
              rowClass="gap-0.5"
              itemClass="h-9 w-9 items-center justify-center rounded-md text-xs text-foreground hover:bg-muted selected:bg-primary selected:text-primary-foreground focus-visible:border focus-visible:border-primary data-outside:text-muted-foreground/30 data-today:border data-today:border-primary/40 data-today:font-semibold data-today:text-primary data-range-middle:bg-primary/10 data-range-middle:rounded-none data-range-start:rounded-r-none data-range-end:rounded-l-none disabled:opacity-25"
              itemStyle={{ fontSize: 12 }}
              renderItem={renderCalendarItem}
              trigger={
                <View class="flex-row items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
                  <Icon
                    icon={CalendarEvent}
                    size={14}
                    class="text-muted-foreground"
                  />
                  <Text
                    class={
                      from() || to()
                        ? "min-w-0 flex-1 truncate text-xs text-foreground"
                        : "min-w-0 flex-1 truncate text-xs text-muted-foreground"
                    }
                  >
                    {dateLabel()}
                  </Text>
                  <Icon
                    icon={ChevronDown}
                    size={13}
                    class="text-muted-foreground"
                  />
                </View>
              }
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
        日期范围包含起止两天；留空表示不限。
      </Text>
    </View>
  );
}
