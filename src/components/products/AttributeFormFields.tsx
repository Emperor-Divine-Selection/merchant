import { Text, View } from "nsh";
import { Input, Select } from "nsh/base";

import type { CategoryAttribute } from "../../api/types";

/**
 * 参数表单字段。
 * select 行用「属性 ID + 当前值」做 key：选择后重建该行，
 * 自定义 trigger 才能拿到新值；text/number 行保持稳定，避免输入时失焦。
 */
export function AttributeFormFields(props: {
  attributes: CategoryAttribute[];
  valueOf: (attributeId: string) => string;
  canManage: boolean;
  testIDPrefix: string;
  onChange: (attributeId: string, value: string) => void;
}) {
  function fieldHeader(current: CategoryAttribute) {
    return (
      <View class="flex-row items-baseline justify-between gap-3">
        <Text class="text-xs text-muted-foreground">
          {current.name}
          {current.is_required ? " *" : ""}
        </Text>
        {current.input_type === "select" ? (
          <Text class="text-[10px] text-muted-foreground/60">
            从选项中选择
          </Text>
        ) : null}
      </View>
    );
  }

  if (!props.canManage) {
    return (
      <View class="max-w-[720px] gap-4">
        <Each of={props.attributes} key={(attribute) => attribute.id}>
          {(attribute) => {
            const current = attribute();
            const value = props.valueOf(current.id);
            const label =
              current.input_type === "select"
                ? current.options.find((option) => option.id === value)?.value
                : value;
            return (
              <View class="gap-1.5">
                {fieldHeader(current)}
                <Text class="text-sm text-foreground">{label || "—"}</Text>
              </View>
            );
          }}
        </Each>
      </View>
    );
  }

  const textAttributes = props.attributes.filter(
    (attribute) => attribute.input_type !== "select",
  );
  const selectAttributes = props.attributes.filter(
    (attribute) => attribute.input_type === "select",
  );

  return (
    <View class="max-w-[720px] gap-4">
      <Each of={textAttributes} key={(attribute) => attribute.id}>
        {(attribute) => {
          const current = attribute();
          return (
            <View class="gap-1.5">
              {fieldHeader(current)}
              <Input
                testID={`${props.testIDPrefix}-${current.id}`}
                value={props.valueOf(current.id)}
                onChange={({ value }) => props.onChange(current.id, value)}
                placeholder={
                  current.input_type === "number"
                    ? "输入数字"
                    : "输入参数值"
                }
                class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
              />
            </View>
          );
        }}
      </Each>

      {() => {
        const rows = selectAttributes.map((attribute) => ({
          attribute,
          value: props.valueOf(attribute.id),
        }));

        return (
          <View class="gap-4">
            <Each
              of={rows}
              key={(row) => `${row.attribute.id}:${row.value}`}
            >
              {(row) => {
                const current = row().attribute;
                const value = row().value;
                return (
                  <View class="gap-1.5">
                    {fieldHeader(current)}
                    <Select
                      testID={`${props.testIDPrefix}-${current.id}`}
                      value={value}
                      items={[
                        { value: "", title: "请选择" },
                        ...current.options.map((option) => ({
                          value: option.id,
                          title: option.value,
                        })),
                      ]}
                      onChange={({ value: next }) =>
                        props.onChange(current.id, next ?? "")
                      }
                      popupClass="w-[320px] rounded-lg border border-border bg-popover p-1 shadow-lg"
                      listClass="gap-0.5"
                      itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
                      trigger={
                        <View
                          testID={`${props.testIDPrefix}-trigger-${current.id}`}
                          class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5"
                        >
                          <Text class="text-sm text-foreground">
                            {current.options.find(
                              (option) => option.id === value,
                            )?.value ?? "请选择"}
                          </Text>
                          <Text class="text-[10px] text-muted-foreground">
                            ▾
                          </Text>
                        </View>
                      }
                    />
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
