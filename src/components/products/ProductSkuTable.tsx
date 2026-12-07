import { Text, View } from "nsh";
import { Button } from "nsh/base";

import type { ProductSku } from "../../api/types";
import { formatPrice } from "../../utils/format";
import { StatusPill, type StatusTone } from "../StatusPill";

function statusMeta(status: string): { tone: StatusTone; label: string } {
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

export function ProductSkuTable(props: {
  skus: ProductSku[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (sku: ProductSku) => void;
  onDelete: (sku: ProductSku) => void;
}) {
  return (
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
        <Text class="w-[100px] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          操作
        </Text>
      </View>

      <Each of={props.skus} key={(sku) => sku.id}>
        {(sku) => {
          const meta = statusMeta(sku().status);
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
                {sku().original_price_cents === null
                  ? "—"
                  : formatPrice(sku().original_price_cents ?? 0)}
              </Text>
              <View class="w-[70px]">
                <StatusPill tone={meta.tone} label={meta.label} />
              </View>
              <View class="w-[100px] flex-row items-center gap-1">
                {() =>
                  props.canEdit ? (
                    <Button
                      testID={`product-sku-edit-${sku().id}`}
                      onPress={() => props.onEdit(sku())}
                      class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
                    >
                      <Text class="text-[10px] text-muted-foreground">
                        编辑
                      </Text>
                    </Button>
                  ) : null
                }
                {() =>
                  props.canDelete && props.skus.length > 1 ? (
                    <Button
                      testID={`product-sku-delete-${sku().id}`}
                      onPress={() => props.onDelete(sku())}
                      class="rounded border border-destructive/30 bg-destructive/10 px-1.5 py-1 hover:bg-destructive/15 active:bg-destructive/20"
                    >
                      <Text class="text-[10px] text-destructive">删除</Text>
                    </Button>
                  ) : null
                }
              </View>
            </View>
          );
        }}
      </Each>
    </View>
  );
}
