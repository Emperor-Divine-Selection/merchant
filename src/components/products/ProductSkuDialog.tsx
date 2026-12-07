import { signal, View } from "nsh";

import { ApiError } from "../../api/client";
import {
  addMerchantProductSku,
  updateMerchantSku,
  updateMerchantSkuPrice,
} from "../../api/merchant-products";
import type {
  MerchantProductDetail,
  ProductSku,
} from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogCloseButton } from "../DialogCloseButton";
import {
  ProductSkuForm,
  type SkuSubmitPayload,
} from "./ProductSkuForm";

export type SkuGroupChoice = {
  id: string;
  name: string;
  values: { id: string; value: string }[];
};

export function ProductSkuDialog(props: {
  mode: "edit" | "new";
  sku: ProductSku | null;
  detail: MerchantProductDetail;
  groups: SkuGroupChoice[];
  canManageSku: boolean;
  canEditPrice: boolean;
  onClose: () => void;
  onSaved: (detail: MerchantProductDetail) => void;
  onRefresh: () => void;
}) {
  const saving = signal(false);
  const error = signal<string | null>(null);

  async function submit(payload: SkuSubmitPayload) {
    if (saving()) {
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      const sku = props.sku;

      if (props.mode === "edit" && sku !== null) {
        let updated: MerchantProductDetail | null = null;

        if (props.canManageSku) {
          updated = await updateMerchantSku(sku.id, {
            sku_code: payload.skuCode,
            status: payload.status,
          });
        }

        if (props.canEditPrice) {
          updated = await updateMerchantSkuPrice(sku.id, {
            price_cents: payload.priceCents,
            original_price_cents: payload.originalCents ?? 0,
          });
        }

        if (updated !== null) {
          props.onSaved(updated);
        }
        toast.success("SKU 已更新");
      } else {
        const updated = await addMerchantProductSku(props.detail.id, {
          sku_code: payload.skuCode || undefined,
          spec_value_ids: payload.specValueIds,
          price_cents: payload.priceCents,
          original_price_cents: payload.originalCents ?? undefined,
        });
        props.onSaved(updated);
        toast.success("SKU 已新增");
      }

      props.onClose();
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        error.set("商品状态已经变化，正在刷新");
        props.onRefresh();
      } else {
        error.set(
          apiErrorMessage(failure, "保存 SKU 失败", {
            1003: "SKU 信息不合法，请检查编码、价格和规格组合",
            1005: "没有修改 SKU 的权限",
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
    <ContentDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          props.onClose();
        }
      }}
      closeOnEscape={!saving()}
      closeOnBackdropPress={!saving()}
      widthClass="w-[520px]"
      class="gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <View class="relative">
        <DialogCloseButton
          testID="product-sku-close"
          disabled={saving()}
          class="absolute right-0 top-0 z-10"
          onPress={props.onClose}
        />
        <ProductSkuForm
          mode={props.mode}
          sku={props.sku}
          groups={props.groups}
          existingSkus={props.detail.skus}
          canManageSku={props.canManageSku}
          canEditPrice={props.canEditPrice}
          saving={saving()}
          error={error()}
          onCancel={props.onClose}
          onSubmit={submit}
        />
      </View>
    </ContentDialog>
  );
}
