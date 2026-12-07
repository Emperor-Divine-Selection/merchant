import { resource, signal, Text, View } from "nsh";
import { Button, Input, Select } from "nsh/base";

import { ApiError } from "../../api/client";
import { listMerchantCategoryAttributes } from "../../api/merchant-catalog";
import { replaceMerchantProductAttributes } from "../../api/merchant-products";
import type {
  CategoryAttribute,
  MerchantProductAttributeInput,
  MerchantProductDetail,
} from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";

function initialValue(
  attribute: CategoryAttribute,
  detail: MerchantProductDetail,
): string {
  const current = detail.attributes.find(
    (item) => item.attribute_id === attribute.id,
  );

  if (attribute.input_type === "select") {
    const option = attribute.options.find(
      (item) => item.value === current?.value,
    );
    return option?.id ?? "";
  }

  return current?.value ?? "";
}

export function ProductAttributesSection(props: {
  detail: MerchantProductDetail;
  canManage: boolean;
  onSaved: (detail: MerchantProductDetail) => void;
  onRefresh: () => void;
}) {
  const attributes = resource(() =>
    listMerchantCategoryAttributes(props.detail.category.id),
  );
  const saved = signal<MerchantProductDetail>(props.detail);
  const edits = signal<Record<string, string>>({});
  const saving = signal(false);
  const error = signal<string | null>(null);

  const valueOf = (attribute: CategoryAttribute): string =>
    edits()[attribute.id] ?? initialValue(attribute, saved());

  const setValue = (attributeId: string, value: string) => {
    edits.update((map) => ({ ...map, [attributeId]: value }));
  };

  const dirty = () => {
    const list = attributes();
    if (list === undefined) {
      return false;
    }
    return list.some(
      (attribute) => valueOf(attribute) !== initialValue(attribute, saved()),
    );
  };

  async function save() {
    if (saving() || !dirty()) {
      return;
    }

    const list = attributes();
    if (list === undefined) {
      return;
    }

    const inputs: MerchantProductAttributeInput[] = [];

    for (const attribute of list) {
      const raw = valueOf(attribute).trim();
      if (raw === "") {
        if (attribute.is_required) {
          error.set(`请填写参数：${attribute.name}`);
          return;
        }
        continue;
      }

      if (attribute.input_type === "select") {
        inputs.push({ attribute_id: attribute.id, option_id: raw });
      } else {
        inputs.push({ attribute_id: attribute.id, value_text: raw });
      }
    }

    saving.set(true);
    error.set(null);

    try {
      const updated = await replaceMerchantProductAttributes(
        props.detail.id,
        inputs,
      );
      saved.set(updated);
      edits.set({});
      props.onSaved(updated);
      toast.success("商品参数已更新");
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        error.set("商品状态已经变化，正在刷新");
        props.onRefresh();
      } else {
        error.set(
          apiErrorMessage(failure, "保存商品参数失败", {
            1003: "参数不符合要求，请检查必填项和数字格式",
            1005: "没有修改商品参数的权限",
          }),
        );
        if (failure instanceof ApiError && failure.code === 1002) {
          auth.refresh();
        }
      }
    } finally {
      saving.set(false);
    }
  }

  return (
    <View class="gap-4 rounded-xl border border-border bg-card p-5">
      <View class="gap-0.5">
        <Text class="text-sm font-medium text-foreground">商品参数</Text>
        <Text class="text-[11px] text-muted-foreground">
          按类目参数填写；选项类参数从下拉框选择，整体保存后替换
        </Text>
      </View>

      {() => {
        if (attributes.loading() && attributes() === undefined) {
          return (
            <Text class="text-xs text-muted-foreground">
              正在读取类目参数…
            </Text>
          );
        }

        if (attributes.error()) {
          return (
            <View class="flex-row items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2">
              <Text class="text-xs text-destructive">
                {apiErrorMessage(attributes.error(), "类目参数加载失败", {
                  1005: "没有查看类目参数的权限",
                })}
              </Text>
              <Button
                onPress={() => attributes.refetch()}
                class="rounded-md border border-destructive/30 px-2.5 py-1.5"
              >
                <Text class="text-[11px] text-destructive">重试</Text>
              </Button>
            </View>
          );
        }

        const list = attributes();
        if (list === undefined || list.length === 0) {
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
                const value = valueOf(current);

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
                      if (!props.canManage) {
                        const label =
                          current.input_type === "select"
                            ? current.options.find(
                                (option) => option.id === value,
                              )?.value
                            : value;
                        return (
                          <Text class="text-sm text-foreground">
                            {label || "—"}
                          </Text>
                        );
                      }

                      if (current.input_type === "select") {
                        return (
                          <Select
                            testID={`product-attribute-${current.id}`}
                            value={value}
                            items={[
                              { value: "", title: "请选择" },
                              ...current.options.map((option) => ({
                                value: option.id,
                                title: option.value,
                              })),
                            ]}
                            onChange={({ value: next }) =>
                              setValue(current.id, next ?? "")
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
                          testID={`product-attribute-${current.id}`}
                          value={value}
                          onChange={({ value: next }) =>
                            setValue(current.id, next)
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

      {() =>
        error() === null ? null : (
          <Text class="text-xs text-destructive">{error()}</Text>
        )
      }

      <View class="flex-row items-center justify-between border-t border-border pt-4">
        <Text class="text-[11px] text-muted-foreground">
          带 * 的参数为必填
        </Text>
        {() =>
          props.canManage ? (
            <Button
              testID="product-attributes-save"
              onPress={save}
              disabled={!dirty() || saving()}
              busy={saving()}
              class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
            >
              <Text class="text-xs font-semibold text-primary-foreground">
                {saving() ? "保存中…" : "保存参数"}
              </Text>
            </Button>
          ) : (
            <Text class="text-[11px] text-muted-foreground">
              没有修改权限
            </Text>
          )
        }
      </View>
    </View>
  );
}
