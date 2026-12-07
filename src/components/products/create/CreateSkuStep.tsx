import { Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import type {
  SkuCombination,
  SkuDraft,
  SpecGroupChoice,
} from "../../../utils/sku-combinations";

export function CreateSkuStep(props: {
  groups: () => SpecGroupChoice[];
  loading: () => boolean;
  error: () => unknown;
  errorMessage: (error: unknown) => string;
  onRetry: () => void;
  selectedGroupIds: () => string[];
  selectedValues: () => Record<string, string[]>;
  combinations: () => SkuCombination[];
  draft: (key: string) => SkuDraft;
  onToggleGroup: (groupId: string) => void;
  onToggleValue: (groupId: string, valueId: string) => void;
  onDraftChange: (key: string, field: keyof SkuDraft, value: string) => void;
}) {
  return (
    <View class="gap-5">
      <View class="gap-0.5">
        <Text class="text-sm font-medium text-foreground">SKU 组合</Text>
        <Text class="text-[11px] text-muted-foreground">
          选择规格组和值，自动生成组合；不选规格时创建一个默认 SKU
        </Text>
      </View>

      {() => {
        if (props.loading() && props.groups().length === 0) {
          return (
            <Text class="text-xs text-muted-foreground">
              正在读取规格组…
            </Text>
          );
        }

        const failure = props.error();
        if (failure !== null && failure !== undefined) {
          return (
            <View class="flex-row items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2">
              <Text class="text-xs text-destructive">
                {props.errorMessage(failure)}
              </Text>
              <Button
                onPress={props.onRetry}
                class="rounded-md border border-destructive/30 px-2.5 py-1.5"
              >
                <Text class="text-[11px] text-destructive">重试</Text>
              </Button>
            </View>
          );
        }

        return (
          <View class="gap-4">
            <View class="gap-2">
              <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                规格组
              </Text>
              <View class="flex-row flex-wrap gap-2">
                {() => {
                  const rows = props.groups().map((group) => ({
                    group,
                    selected: props.selectedGroupIds().includes(group.id),
                  }));

                  return (
                    <View class="flex-row flex-wrap gap-2">
                      <Each
                        of={rows}
                        key={(row) => `${row.group.id}:${row.selected}`}
                      >
                        {(row) => {
                          const group = row().group;
                          const selected = row().selected;
                          return (
                            <View
                              role="button"
                              testID={`create-sku-group-${group.id}`}
                              accessibilityLabel={`规格组：${group.name}`}
                              onPress={() => props.onToggleGroup(group.id)}
                              class={
                                selected
                                  ? "rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5"
                                  : "rounded-full border border-border px-3 py-1.5 hover:bg-muted active:bg-muted"
                              }
                            >
                              <Text
                                class={
                                  selected
                                    ? "text-xs text-primary"
                                    : "text-xs text-muted-foreground"
                                }
                              >
                                {group.name}
                              </Text>
                            </View>
                          );
                        }}
                      </Each>
                    </View>
                  );
                }}
              </View>
            </View>

            {() => {
              const selected = props
                .groups()
                .filter((group) =>
                  props.selectedGroupIds().includes(group.id),
                )
                .map((group) => ({
                  ...group,
                  values: group.values.map((value) => ({
                    ...value,
                    checked: (props.selectedValues()[group.id] ?? []).includes(
                      value.id,
                    ),
                  })),
                }));

              if (selected.length === 0) {
                return (
                  <Text class="text-xs text-muted-foreground">
                    当前会创建一个默认 SKU；需要多规格时先选规格组
                  </Text>
                );
              }

              return (
                <View class="gap-3">
                  <Each of={selected} key={(group) => group.id}>
                    {(group) => (
                      <View class="gap-2">
                        <Text class="text-xs text-muted-foreground">
                          {group().name}
                        </Text>
                        <View class="flex-row flex-wrap gap-2">
                          <Each
                            of={group().values}
                            key={(value) =>
                              `${value.id}:${value.checked}`
                            }
                          >
                            {(value) => (
                              <View
                                role="button"
                                testID={`create-sku-value-${group().id}-${value().id}`}
                                accessibilityLabel={`${group().name}：${value().value}`}
                                onPress={() =>
                                  props.onToggleValue(
                                    group().id,
                                    value().id,
                                  )
                                }
                                class={
                                  value().checked
                                    ? "rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1.5"
                                    : "rounded-md border border-border px-2.5 py-1.5 hover:bg-muted active:bg-muted"
                                }
                              >
                                <Text
                                  class={
                                    value().checked
                                      ? "text-xs text-primary"
                                      : "text-xs text-muted-foreground"
                                  }
                                >
                                  {value().value}
                                </Text>
                              </View>
                            )}
                          </Each>
                        </View>
                      </View>
                    )}
                  </Each>
                </View>
              );
            }}
          </View>
        );
      }}

      {() => {
        const combinations = props.combinations();
        if (combinations.length === 0) {
          return (
            <Text class="text-xs text-destructive">
              每个已选规格组至少选择一个值
            </Text>
          );
        }

        return (
          <View class="gap-2">
            <Text class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              组合与价格（元）
            </Text>
            <View class="flex-row items-center gap-2 px-3">
              <Text class="flex-1 text-[10px] text-muted-foreground">
                规格
              </Text>
              <Text class="w-[120px] text-[10px] text-muted-foreground">
                售价
              </Text>
              <Text class="w-[120px] text-[10px] text-muted-foreground">
                划线价
              </Text>
              <Text class="w-[140px] text-[10px] text-muted-foreground">
                编码
              </Text>
            </View>

            <Each of={combinations} key={(combination) => combination.key}>
              {(combination, index) => {
                const value = props.draft(combination().key);
                return (
                  <View class="flex-row items-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-2">
                    <Text class="flex-1 truncate text-sm text-foreground">
                      {combination().labels.join(" / ")}
                    </Text>
                    <View class="w-[120px]">
                      <Input
                        testID={`create-sku-price-${index()}`}
                        value={value.price}
                        onChange={({ value: next }) =>
                          props.onDraftChange(
                            combination().key,
                            "price",
                            next,
                          )
                        }
                        placeholder="0.00"
                        class="rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
                      />
                    </View>
                    <View class="w-[120px]">
                      <Input
                        testID={`create-sku-original-${index()}`}
                        value={value.original}
                        onChange={({ value: next }) =>
                          props.onDraftChange(
                            combination().key,
                            "original",
                            next,
                          )
                        }
                        placeholder="0.00"
                        class="rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
                      />
                    </View>
                    <View class="w-[140px]">
                      <Input
                        testID={`create-sku-code-${index()}`}
                        value={value.code}
                        onChange={({ value: next }) =>
                          props.onDraftChange(
                            combination().key,
                            "code",
                            next,
                          )
                        }
                        maxLength={64}
                        placeholder="可选"
                        class="rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
                      />
                    </View>
                  </View>
                );
              }}
            </Each>
          </View>
        );
      }}
    </View>
  );
}
