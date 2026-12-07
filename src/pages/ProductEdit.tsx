import { effect, resource, Scroll, Text, View } from "nsh";

import { ApiError } from "../api/client";
import { listMerchantBrands } from "../api/merchant-catalog";
import { getMerchantProduct } from "../api/merchant-products";
import { ListError } from "../components/list/ListError";
import { ProductBaseSection } from "../components/products/ProductBaseSection";
import { ProductAttributesSection } from "../components/products/ProductAttributesSection";
import { ProductImagesSection } from "../components/products/ProductImagesSection";
import { ProductSkuSection } from "../components/products/ProductSkuSection";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";

export function ProductEdit(props: { productId: string }) {
  const detail = resource(() => getMerchantProduct(props.productId));
  const brands = resource(() => listMerchantBrands());

  effect(() => {
    const failure = detail.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

  const canEdit = () =>
    auth.hasPermission("product.edit") && !(detail()?.archived ?? false);
  const canManageImages = () =>
    auth.hasPermission("product.images.manage") &&
    !(detail()?.archived ?? false);
  const canManageAttributes = () =>
    auth.hasPermission("product.attributes.manage") &&
    !(detail()?.archived ?? false);
  const canManageSku = () =>
    auth.hasPermission("product.sku.manage") &&
    !(detail()?.archived ?? false);
  const canEditPrice = () =>
    auth.hasPermission("product.price.edit") &&
    !(detail()?.archived ?? false);

  return (
    <View class="w-full flex-1 gap-5 bg-background p-6">
      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          商品
        </Text>
        <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
          编辑商品
        </Text>
        <Text class="text-xs text-muted-foreground">
          修改基础信息与图集；参数和 SKU 在后续页面编辑
        </Text>
      </View>

      <Scroll class="flex-1">
        {() => {
          if (detail.loading() && detail() === undefined) {
            return (
              <View class="min-h-[360px] items-center justify-center">
                <Text class="text-sm text-muted-foreground">
                  正在读取商品资料…
                </Text>
              </View>
            );
          }

          if (detail.error()) {
            return (
              <ListError
                message={apiErrorMessage(detail.error(), "商品资料加载失败", {
                  1005: "没有查看商品资料的权限",
                  1006: "商品不存在或已被删除",
                })}
                onRetry={() => detail.refetch()}
              />
            );
          }

          const data = detail();
          if (data === undefined) {
            return null;
          }

          return (
            <View class="gap-5 pb-2">
              {() =>
                data.archived ? (
                  <View class="rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-3">
                    <Text class="text-sm text-destructive">
                      归档商品不能编辑，请先恢复商品
                    </Text>
                  </View>
                ) : null
              }

              <ProductBaseSection
                detail={data}
                brands={() => brands() ?? []}
                canEdit={canEdit()}
                onSaved={(updated) => detail.mutate(updated)}
                onRefresh={() => detail.refetch()}
              />

              <ProductAttributesSection
                detail={data}
                canManage={canManageAttributes()}
                onSaved={(updated) => detail.mutate(updated)}
                onRefresh={() => detail.refetch()}
              />

              <ProductImagesSection
                detail={data}
                canManage={canManageImages()}
                onSaved={(updated) => detail.mutate(updated)}
                onRefresh={() => detail.refetch()}
              />

              <ProductSkuSection
                detail={data}
                canManageSku={canManageSku()}
                canEditPrice={canEditPrice()}
                onSaved={(updated) => detail.mutate(updated)}
                onRefresh={() => detail.refetch()}
              />
            </View>
          );
        }}
      </Scroll>
    </View>
  );
}
