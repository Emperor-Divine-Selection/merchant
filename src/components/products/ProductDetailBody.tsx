import { Image, Text, View } from "nsh";

import type { MerchantProductDetail, ProductSku } from "../../api/types";
import { formatPrice } from "../../utils/format";
import { DetailField } from "../forms/FormBits";
import { Section } from "../Section";
import { StatusPill, type StatusTone } from "../StatusPill";

function skuStatusMeta(status: string): {
  tone: StatusTone;
  label: string;
} {
  if (status === "on_sale") {
    return { tone: "success", label: "在售" };
  }
  if (status === "off_shelf") {
    return { tone: "warning", label: "停用" };
  }
  return { tone: "neutral", label: "—" };
}

function specText(sku: ProductSku): string {
  if (sku.spec_values.length === 0) {
    return "默认规格";
  }
  return sku.spec_values
    .map((spec) => `${spec.group_name}: ${spec.value}`)
    .join(" / ");
}

export function ProductDetailBody(props: { detail: MerchantProductDetail }) {
  const detail = props.detail;

  return (
    <View class="gap-5">
      <Section title="商品图集">
        {detail.images.length === 0 ? (
          <Text class="text-xs text-muted-foreground">还没有商品图</Text>
        ) : (
          <View class="flex-row flex-wrap gap-3">
            <Each of={detail.images} key={(image) => image.image_key}>
              {(image) => (
                <View class="relative">
                  <Image
                    src={image().image_url}
                    class="h-24 w-24 rounded-lg border border-border"
                  />
                  {() =>
                    image().is_cover ? (
                      <View class="absolute left-1 top-1">
                        <StatusPill tone="success" label="封面" />
                      </View>
                    ) : null
                  }
                </View>
              )}
            </Each>
          </View>
        )}
      </Section>

      <Section title="商品描述">
        <Text class="text-sm leading-6 text-muted-foreground">
          {detail.description || "还没有填写商品描述"}
        </Text>
      </Section>

      <Section title="商品参数">
        {detail.attributes.length === 0 ? (
          <Text class="text-xs text-muted-foreground">还没有填写参数</Text>
        ) : (
          <View class="flex-row flex-wrap gap-4">
            <Each
              of={detail.attributes}
              key={(attribute) => attribute.attribute_id}
            >
              {(attribute) => (
                <View class="w-[220px]">
                  <DetailField
                    label={attribute().name}
                    value={attribute().value}
                  />
                </View>
              )}
            </Each>
          </View>
        )}
      </Section>

      <Section title="SKU">
        <View class="overflow-hidden rounded-lg border border-border">
          <View class="flex-row items-center gap-3 border-b border-border bg-muted/20 px-4 py-3">
            <Text class="flex-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              规格
            </Text>
            <Text class="w-[140px] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              SKU 编码
            </Text>
            <Text class="w-[100px] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              价格
            </Text>
            <Text class="w-[100px] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              划线价
            </Text>
            <Text class="w-[70px] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              状态
            </Text>
          </View>

          <Each of={detail.skus} key={(sku) => sku.id}>
            {(sku) => {
              const meta = skuStatusMeta(sku().status);
              return (
                <View class="flex-row items-center gap-3 border-b border-border px-4 py-3">
                  <Text class="flex-1 truncate text-sm text-foreground">
                    {specText(sku())}
                  </Text>
                  <Text class="w-[140px] truncate font-mono text-xs text-muted-foreground">
                    {sku().sku_code || "—"}
                  </Text>
                  <Text class="w-[100px] text-sm text-foreground">
                    {formatPrice(sku().price_cents)}
                  </Text>
                  <Text class="w-[100px] text-sm text-muted-foreground">
                    {sku().original_price_cents
                      ? formatPrice(sku().original_price_cents ?? 0)
                      : "—"}
                  </Text>
                  <View class="w-[70px]">
                    <StatusPill tone={meta.tone} label={meta.label} />
                  </View>
                </View>
              );
            }}
          </Each>
        </View>
      </Section>
    </View>
  );
}
