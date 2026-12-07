import { Text, View } from "nsh";
import { Select } from "nsh/base";

import { FormField } from "../forms/FormBits";
import type { SkuGroupChoice } from "./ProductSkuDialog";

/**
 * 新增 SKU 时的规格组选择。
 * 每个 select 行用「规格组 ID + 当前值」做 key，选择后重建触发器。
 */
export function ProductSkuSpecPicker(props: {
  groups: SkuGroupChoice[];
  values: () => Record<string, string>;
  onChange: (groupId: string, valueId: string) => void;
}) {
  return (
    <View class="gap-4">
      {() => {
        const rows = props.groups.map((group) => ({
          group,
          value: props.values()[group.id] ?? "",
        }));

        return (
          <View class="gap-4">
            <Each of={rows} key={(row) => `${row.group.id}:${row.value}`}>
              {(row) => {
                const group = row().group;
                const value = row().value;
                return (
                  <FormField label={group.name}>
                    <Select
                      testID={`product-sku-spec-${group.id}`}
                      value={value}
                      items={[
                        { value: "", title: "请选择" },
                        ...group.values.map((item) => ({
                          value: item.id,
                          title: item.value,
                        })),
                      ]}
                      onChange={({ value: next }) =>
                        props.onChange(group.id, next ?? "")
                      }
                      popupClass="w-[320px] rounded-lg border border-border bg-popover p-1 shadow-lg"
                      listClass="gap-0.5"
                      itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
                      trigger={
                        <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                          <Text class="text-sm text-foreground">
                            {group.values.find((item) => item.id === value)
                              ?.value ?? "请选择"}
                          </Text>
                          <Text class="text-[10px] text-muted-foreground">
                            ▾
                          </Text>
                        </View>
                      }
                    />
                  </FormField>
                );
              }}
            </Each>
          </View>
        );
      }}
    </View>
  );
}
