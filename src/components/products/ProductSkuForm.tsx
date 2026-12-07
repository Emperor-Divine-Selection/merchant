import { signal, Text, View } from "nsh";
import { Button, Input, Select } from "nsh/base";

import type { ProductSku } from "../../api/types";
import { parsePriceToCents, priceInputValue } from "../../utils/format";
import { FormField } from "../forms/FormBits";
import type { SkuGroupChoice } from "./ProductSkuDialog";

export type SkuSubmitPayload = {
  skuCode: string;
  status: string;
  priceCents: number;
  originalCents: number | null;
  specValueIds: string[];
};

export function ProductSkuForm(props: {
  mode: "edit" | "new";
  sku: ProductSku | null;
  groups: SkuGroupChoice[];
  existingSkus: ProductSku[];
  canManageSku: boolean;
  canEditPrice: boolean;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (payload: SkuSubmitPayload) => void;
}) {
  const sku = props.sku;
  const editing = () => props.mode === "edit";

  const code = signal(sku?.sku_code ?? "");
  const status = signal(
    sku?.status === "off_shelf" ? "off_shelf" : "on_sale",
  );
  const price = signal(sku ? priceInputValue(sku.price_cents) : "");
  const original = signal(
    sku ? priceInputValue(sku.original_price_cents) : "",
  );
  const specValues = signal<Record<string, string>>({});
  const localError = signal<string | null>(null);

  function specLabel(): string {
    if (sku === null || sku.spec_values.length === 0) {
      return "默认规格";
    }
    return sku.spec_values
      .map((spec) => `${spec.group_name}: ${spec.value}`)
      .join(" / ");
  }

  function statusItems() {
    return [
      { value: "on_sale", title: "在售" },
      { value: "off_shelf", title: "停用" },
    ];
  }

  function submit() {
    if (props.saving) {
      return;
    }

    localError.set(null);

    const trimmedCode = code().trim();
    if (trimmedCode.length > 64) {
      localError.set("SKU 编码不能超过 64 个字符");
      return;
    }

    let priceCents = 0;
    let originalCents: number | null = null;

    if (props.canEditPrice) {
      const parsed = parsePriceToCents(price());
      if (parsed === null || parsed === undefined) {
        localError.set("请输入正确的价格，最多两位小数");
        return;
      }
      priceCents = parsed;

      const parsedOriginal = parsePriceToCents(original());
      if (parsedOriginal === undefined) {
        localError.set("请输入正确的划线价，最多两位小数");
        return;
      }
      if (parsedOriginal !== null && parsedOriginal < priceCents) {
        localError.set("划线价不能低于现价");
        return;
      }
      originalCents = parsedOriginal;
    }

    const specValueIds: string[] = [];

    if (!editing()) {
      if (props.groups.length === 0) {
        localError.set("该商品没有规格组，不能新增 SKU");
        return;
      }

      for (const group of props.groups) {
        const valueId = specValues()[group.id] ?? "";
        if (valueId === "") {
          localError.set(`请选择规格：${group.name}`);
          return;
        }
        specValueIds.push(valueId);
      }

      const signature = [...specValueIds].sort().join(",");
      const duplicate = props.existingSkus.some(
        (item) =>
          [...item.spec_values.map((spec) => spec.value_id)]
            .sort()
            .join(",") === signature,
      );
      if (duplicate) {
        localError.set("这个规格组合已经存在");
        return;
      }
    }

    props.onSubmit({
      skuCode: trimmedCode,
      status: status(),
      priceCents,
      originalCents,
      specValueIds,
    });
  }

  return (
    <View class="gap-4">
      <View class="gap-1">
        <Text class="text-lg text-foreground">
          {editing() ? "编辑 SKU" : "新增 SKU"}
        </Text>
        <Text class="text-xs leading-5 text-muted-foreground">
          {editing()
            ? "规格组合创建后不可修改；可以改编码、状态和价格。"
            : "规格组合创建后不可修改；新组合必须使用与现有 SKU 相同的规格组。"}
        </Text>
      </View>

      {() => {
        if (editing()) {
          return (
            <View class="rounded-lg border border-border bg-background/40 px-3 py-2.5">
              <Text class="text-sm text-foreground">{specLabel()}</Text>
            </View>
          );
        }

        if (props.groups.length === 0) {
          return (
            <Text class="text-sm text-destructive">
              该商品没有规格组，不能新增 SKU
            </Text>
          );
        }

        return (
          <View class="gap-4">
            <Each of={props.groups} key={(group) => group.id}>
              {(group) => (
                <FormField label={group().name}>
                  {() => (
                    <Select
                      testID={`product-sku-spec-${group().id}`}
                      value={specValues()[group().id] ?? ""}
                      items={[
                        { value: "", title: "请选择" },
                        ...group().values.map((value) => ({
                          value: value.id,
                          title: value.value,
                        })),
                      ]}
                      onChange={({ value }) =>
                        specValues.update((map) => ({
                          ...map,
                          [group().id]: value ?? "",
                        }))
                      }
                      popupClass="w-[320px] rounded-lg border border-border bg-popover p-1 shadow-lg"
                      listClass="gap-0.5"
                      itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
                      trigger={
                        <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                          <Text class="text-sm text-foreground">
                            {group().values.find(
                              (value) =>
                                value.id === specValues()[group().id],
                            )?.value ?? "请选择"}
                          </Text>
                          <Text class="text-[10px] text-muted-foreground">
                            ▾
                          </Text>
                        </View>
                      }
                    />
                  )}
                </FormField>
              )}
            </Each>
          </View>
        );
      }}

      {() =>
        props.canManageSku ? (
          <FormField label="SKU 编码" hint="可选，最多 64 个字符">
            <Input
              testID="product-sku-code"
              value={code()}
              onChange={({ value }) => code.set(value)}
              maxLength={64}
              placeholder="例如 BLACK-M"
              class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
            />
          </FormField>
        ) : null
      }

      {() =>
        editing() && props.canManageSku ? (
          <FormField label="状态">
            {() => (
              <Select
                testID="product-sku-status"
                value={status()}
                items={statusItems()}
                onChange={({ value }) => status.set(value ?? "on_sale")}
                popupClass="w-[240px] rounded-lg border border-border bg-popover p-1 shadow-lg"
                listClass="gap-0.5"
                itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
                trigger={
                  <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                    <Text class="text-sm text-foreground">
                      {status() === "off_shelf" ? "停用" : "在售"}
                    </Text>
                    <Text class="text-[10px] text-muted-foreground">▾</Text>
                  </View>
                }
              />
            )}
          </FormField>
        ) : null
      }

      {() =>
        props.canEditPrice ? (
          <View class="gap-4">
            <FormField label="价格" hint="元，最多两位小数">
              <Input
                testID="product-sku-price"
                value={price()}
                onChange={({ value }) => price.set(value)}
                placeholder="0.00"
                class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
              />
            </FormField>

            <FormField label="划线价" hint="可选；留空清除">
              <Input
                testID="product-sku-original"
                value={original()}
                onChange={({ value }) => original.set(value)}
                placeholder="0.00"
                class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
              />
            </FormField>
          </View>
        ) : null
      }

      {() => {
        const message = localError() ?? props.error;
        return message === null ? null : (
          <Text class="text-sm text-destructive">{message}</Text>
        );
      }}

      <View class="flex-row justify-end gap-2">
        <Button
          testID="product-sku-cancel"
          onPress={props.onCancel}
          disabled={props.saving}
          class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
        >
          <Text class="text-xs text-muted-foreground">取消</Text>
        </Button>
        <Button
          testID="product-sku-save"
          onPress={submit}
          disabled={props.saving}
          busy={props.saving}
          class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
        >
          <Text class="text-xs font-semibold text-primary-foreground">
            {props.saving ? "保存中…" : editing() ? "保存修改" : "新增 SKU"}
          </Text>
        </Button>
      </View>
    </View>
  );
}
