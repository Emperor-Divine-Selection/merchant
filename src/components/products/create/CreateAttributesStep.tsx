import { Text, View } from "nsh";
import { Button } from "nsh/base";

import type { CategoryAttribute } from "../../../api/types";
import { AttributeFormFields } from "../AttributeFormFields";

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
          <AttributeFormFields
            attributes={list}
            valueOf={(attributeId) => props.values()[attributeId] ?? ""}
            canManage
            testIDPrefix="create-attribute"
            onChange={props.onChange}
          />
        );
      }}
    </View>
  );
}
