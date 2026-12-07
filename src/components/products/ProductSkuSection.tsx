import { resource, signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../../api/client";
import { listMerchantSpecGroups } from "../../api/merchant-catalog";
import { deleteMerchantSku } from "../../api/merchant-products";
import type {
  MerchantProductDetail,
  ProductSku,
} from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ContentDialog } from "../ContentDialog";
import { DialogHeader } from "../DialogHeader";
import {
  ProductSkuDialog,
  type SkuGroupChoice,
} from "./ProductSkuDialog";
import { ProductSkuTable } from "./ProductSkuTable";

export function ProductSkuSection(props: {
  detail: MerchantProductDetail;
  canManageSku: boolean;
  canEditPrice: boolean;
  onSaved: (detail: MerchantProductDetail) => void;
  onRefresh: () => void;
}) {
  const specGroups = resource(() => listMerchantSpecGroups());
  const dialog = signal<"new" | ProductSku | null>(null);
  const deleting = signal<ProductSku | null>(null);
  const deleteSaving = signal(false);
  const deleteError = signal<string | null>(null);

  function groupChoices(): SkuGroupChoice[] {
    const first = props.detail.skus[0];
    if (first === undefined) {
      return [];
    }

    return first.spec_values.map((spec) => {
      const group = specGroups()?.find((item) => item.id === spec.group_id);
      if (group !== undefined) {
        return {
          id: group.id,
          name: group.name,
          values: group.values.map((value) => ({
            id: value.id,
            value: value.value,
          })),
        };
      }

      const values = new Map<string, string>();
      for (const sku of props.detail.skus) {
        for (const item of sku.spec_values) {
          if (item.group_id === spec.group_id) {
            values.set(item.value_id, item.value);
          }
        }
      }

      return {
        id: spec.group_id,
        name: spec.group_name,
        values: Array.from(values, ([id, value]) => ({ id, value })),
      };
    });
  }

  async function confirmDelete() {
    const sku = deleting();
    if (sku === null || deleteSaving()) {
      return;
    }

    deleteSaving.set(true);
    deleteError.set(null);

    try {
      const updated = await deleteMerchantSku(sku.id);
      props.onSaved(updated);
      toast.success("SKU 已删除");
      deleting.set(null);
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        deleteError.set("商品状态已经变化，正在刷新");
        props.onRefresh();
      } else {
        deleteError.set(
          apiErrorMessage(failure, "删除 SKU 失败", {
            1003: "至少要保留一个 SKU",
            1005: "没有删除 SKU 的权限",
          }),
        );
        if (failure instanceof ApiError && failure.code === 1002) {
          auth.refresh();
        }
      }
    } finally {
      deleteSaving.set(false);
    }
  }

  return (
    <View class="gap-4 rounded-xl border border-border bg-card p-5">
      <View class="flex-row items-start justify-between gap-4">
        <View class="gap-0.5">
          <Text class="text-sm font-medium text-foreground">SKU</Text>
          <Text class="text-[11px] text-muted-foreground">
            规格组合创建后不可修改；至少保留一个 SKU
          </Text>
        </View>

        {() =>
          props.canManageSku && props.canEditPrice ? (
            <Button
              testID="product-sku-add"
              onPress={() => dialog.set("new")}
              disabled={specGroups.loading() || groupChoices().length === 0}
              class="rounded-md border border-border bg-background px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
            >
              <Text class="text-xs text-foreground">新增 SKU</Text>
            </Button>
          ) : null
        }
      </View>

      <ProductSkuTable
        skus={props.detail.skus}
        canEdit={props.canManageSku || props.canEditPrice}
        canDelete={props.canManageSku}
        onEdit={(sku) => dialog.set(sku)}
        onDelete={(sku) => {
          deleteError.set(null);
          deleting.set(sku);
        }}
      />

      {() =>
        props.detail.skus.length <= 1 ? (
          <Text class="text-[11px] text-muted-foreground">
            当前只有一个 SKU，不能删除
          </Text>
        ) : null
      }

      {() => {
        const target = dialog();
        if (target === null) {
          return null;
        }

        return (
          <ProductSkuDialog
            mode={target === "new" ? "new" : "edit"}
            sku={target === "new" ? null : target}
            detail={props.detail}
            groups={groupChoices()}
            canManageSku={props.canManageSku}
            canEditPrice={props.canEditPrice}
            onClose={() => dialog.set(null)}
            onSaved={props.onSaved}
            onRefresh={props.onRefresh}
          />
        );
      }}

      {() => {
        const sku = deleting();
        if (sku === null) {
          return null;
        }

        return (
          <ContentDialog
            open
            onOpenChange={(open) => {
              if (!open && !deleteSaving()) {
                deleting.set(null);
              }
            }}
            closeOnEscape={!deleteSaving()}
            closeOnBackdropPress={!deleteSaving()}
            widthClass="w-[420px]"
            class="gap-4 rounded-2xl border border-border bg-card p-6"
          >
            <DialogHeader
              title="删除 SKU"
              description="确定删除这个规格组合吗？删除后不能恢复。"
              closeTestID="product-sku-delete-close"
              disabled={deleteSaving()}
              onClose={() => deleting.set(null)}
            />

            {() =>
              deleteError() === null ? null : (
                <Text class="text-sm text-destructive">{deleteError()}</Text>
              )
            }

            <View class="flex-row justify-end gap-2">
              <Button
                testID="product-sku-delete-cancel"
                onPress={() => deleting.set(null)}
                disabled={deleteSaving()}
                class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
              >
                <Text class="text-xs text-muted-foreground">取消</Text>
              </Button>
              <Button
                testID="product-sku-delete-confirm"
                onPress={confirmDelete}
                disabled={deleteSaving()}
                busy={deleteSaving()}
                class="rounded-md bg-destructive px-3 py-2 hover:bg-destructive/90 active:bg-destructive/90 disabled:opacity-40"
              >
                <Text class="text-xs font-semibold text-white">
                  {deleteSaving() ? "删除中…" : "确认删除"}
                </Text>
              </Button>
            </View>
          </ContentDialog>
        );
      }}
    </View>
  );
}
