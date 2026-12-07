import { Text, View } from "nsh";
import { Button, Input, Select } from "nsh/base";

import type { CategoryAttribute } from "../../../api/types";

export function CreateAttributesStep(props: {
  attributes: () => CategoryAttribute[];
  loading: () => boolean;
  error: () => unknown;
  values: () => Record<string, string>;
  errorMessage: (error: unknown) => string;
  onChange: (attributeId: string, value: string) => void;
  onRetry: () => void;
}) {
  return (
    <View class="gap-4">
      <View class="gap-0.5">
        <Text class="text-sm font-medium text-foreground">商品参数</Text>
        <Text class="text-[11px] text-muted-foreground">
          按类目参数填写；带 * 的为必填，选项类参数从下拉框选择
        </Text>
      </View>

      {() => {
        if (props.loading() && props.attributes().length === 0) {
          return (
            <Text class="text-xs text-muted-foreground">
              正在读取类目参数…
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

        const list = props.attributes();
        if (list.length === 0) {
          return (
            <Text class="text-xs text-muted-foreground">
              该类目没有需要填写的参数
            </Text>
          );
        }

        return (
          <View class="max-w-[720px] gap-4">
            <Each of={list} key={(attribute) => attribute.id}>
              {(attribute) => {
                const current = attribute();
                const value = props.values()[current.id] ?? "";

                return (
                  <View class="gap-1.5">
                    <View class="flex-row items-baseline justify-between gap-3">
                      <Text class="text-xs text-muted-foreground">
                        {current.name}
                        {current.is_required ? " *" : ""}
                      </Text>
                      {() =>
                        current.input_type === "select" ? (
                          <Text class="text-[10px] text-muted-foreground/60">
                            从选项中选择
                          </Text>
                        ) : null
                      }
                    </View>

                    {() => {
                      if (current.input_type === "select") {
                        return (
                          <Select
                            testID={`create-attribute-${current.id}`}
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
                              <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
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
                        );
                      }

                      return (
                        <Input
                          testID={`create-attribute-${current.id}`}
                          value={value}
                          onChange={({ value: next }) =>
                            props.onChange(current.id, next)
                          }
                          placeholder={
                            current.input_type === "number"
                              ? "输入数字"
                              : "输入参数值"
                          }
                          class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
                        />
                      );
                    }}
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
