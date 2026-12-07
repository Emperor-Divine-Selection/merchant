import { effect, resource, Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../api/client";
import {
  archiveMerchantProduct,
  getMerchantProduct,
  offShelfMerchantProduct,
  publishMerchantProduct,
  restoreMerchantProduct,
} from "../api/merchant-products";
import { ContentDialog } from "../components/ContentDialog";
import { DialogHeader } from "../components/DialogHeader";
import { ListError } from "../components/list/ListError";
import { ProductDetailBody } from "../components/products/ProductDetailBody";
import {
  ProductDetailHeader,
  type ProductAction,
} from "../components/products/ProductDetailHeader";
import { auth } from "../stores/auth";
import { toast } from "../stores/toast";
import { apiErrorMessage } from "../utils/api-error";
import { formatDateTime } from "../utils/format";

type ActionMeta = {
  title: string;
  description: string;
  confirm: string;
  success: string;
  danger?: boolean;
};

const ACTION_META: Record<ProductAction, ActionMeta> = {
  publish: {
    title: "上架商品",
    description: "上架前会重新校验商品资料；成功后商品会出现在顾客端。",
    confirm: "确认上架",
    success: "商品已上架",
  },
  off_shelf: {
    title: "下架商品",
    description: "下架后商品会从顾客端消失，可以随时重新上架。",
    confirm: "确认下架",
    success: "商品已下架",
  },
  archive: {
    title: "归档商品",
    description:
      "归档后不能编辑、上下架或操作 SKU；可以在「只看归档」里找到并恢复。",
    confirm: "确认归档",
    success: "商品已归档",
    danger: true,
  },
  restore: {
    title: "恢复商品",
    description: "恢复后商品不会自动上架，需要手动上架。",
    confirm: "确认恢复",
    success: "商品已恢复",
  },
};

export function ProductDetail(props: {
  productId: string;
  onEditProduct: () => void;
}) {
  const detail = resource(() => getMerchantProduct(props.productId));
  const pending = signal<ProductAction | null>(null);
  const running = signal(false);
  const actionError = signal<string | null>(null);

  effect(() => {
    const failure = detail.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

  const canPublish = () => auth.hasPermission("product.publish");
  const canOffShelf = () => auth.hasPermission("product.off_shelf");
  const canArchive = () => auth.hasPermission("product.archive");
  const canRestore = () => auth.hasPermission("product.restore");
  const canEdit = () =>
    auth.hasPermission("product.edit") ||
    auth.hasPermission("product.images.manage");

  function ask(action: ProductAction) {
    if (running()) {
      return;
    }
    actionError.set(null);
    pending.set(action);
  }

  function close() {
    if (running()) {
      return;
    }
    pending.set(null);
    actionError.set(null);
  }

  async function confirmAction() {
    const action = pending();
    if (action === null || running()) {
      return;
    }

    running.set(true);
    actionError.set(null);

    try {
      if (action === "publish") {
        await publishMerchantProduct(props.productId);
      } else if (action === "off_shelf") {
        await offShelfMerchantProduct(props.productId);
      } else if (action === "archive") {
        await archiveMerchantProduct(props.productId);
      } else {
        await restoreMerchantProduct(props.productId);
      }

      toast.success(ACTION_META[action].success);
      pending.set(null);
      detail.refetch();
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        pending.set(null);
        toast.error("商品状态已经变化", "已刷新最新状态");
        detail.refetch();
      } else {
        actionError.set(
          apiErrorMessage(failure, "操作失败，请稍后重试", {
            1003: "商品资料不完整，暂时不能上架",
            1005: "没有权限执行这个操作",
          }),
        );
        if (failure instanceof ApiError && failure.code === 1002) {
          auth.refresh();
        }
      }
    } finally {
      running.set(false);
    }
  }

  return (
    <View class="w-full flex-1 gap-5 bg-background p-6">
      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          商品
        </Text>
        <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
          商品详情
        </Text>
      </View>

      <Scroll class="flex-1">
        {() => {
          if (detail.loading() && detail() === undefined) {
            return (
              <View class="min-h-[360px] items-center justify-center">
                <Text class="text-sm text-muted-foreground">
                  正在读取商品详情…
                </Text>
              </View>
            );
          }

          if (detail.error()) {
            return (
              <ListError
                message={apiErrorMessage(detail.error(), "商品详情加载失败", {
                  1005: "没有查看商品详情的权限",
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
            <View class="gap-4 pb-2">
              <ProductDetailHeader
                detail={data}
                canEdit={canEdit()}
                canPublish={canPublish()}
                canOffShelf={canOffShelf()}
                canArchive={canArchive()}
                canRestore={canRestore()}
                onEdit={props.onEditProduct}
                onAction={ask}
              />

              {() =>
                data.forced_off_shelf ? (
                  <View class="gap-1 rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-3">
                    <Text class="text-sm font-medium text-destructive">
                      商品已被运营强制下架
                    </Text>
                    <Text class="text-xs leading-5 text-destructive/80">
                      原因：{data.forced_off_shelf_reason || "未填写"} ·{" "}
                      {formatDateTime(data.forced_off_shelf_at)}
                      ；解除后需要手动上架。
                    </Text>
                  </View>
                ) : null
              }

              <Text class="text-[10px] text-muted-foreground">
                创建于 {formatDateTime(data.created_at)}
              </Text>

              <ProductDetailBody detail={data} />
            </View>
          );
        }}
      </Scroll>

      {() => {
        const action = pending();
        if (action === null) {
          return null;
        }

        const meta = ACTION_META[action];

        return (
          <ContentDialog
            open
            onOpenChange={(open) => {
              if (!open) {
                close();
              }
            }}
            closeOnEscape={!running()}
            closeOnBackdropPress={!running()}
            widthClass="w-[420px]"
            class="gap-4 rounded-2xl border border-border bg-card p-6"
          >
            <DialogHeader
              title={meta.title}
              description={meta.description}
              closeTestID="product-action-close"
              disabled={running()}
              onClose={close}
            />

            {() =>
              actionError() === null ? null : (
                <Text class="text-sm text-destructive">{actionError()}</Text>
              )
            }

            <View class="flex-row justify-end gap-2">
              <Button
                testID="product-action-cancel"
                onPress={close}
                disabled={running()}
                class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
              >
                <Text class="text-xs text-muted-foreground">取消</Text>
              </Button>
              <Button
                testID="product-action-confirm"
                onPress={confirmAction}
                disabled={running()}
                busy={running()}
                class={
                  meta.danger
                    ? "rounded-md bg-destructive px-3 py-2 hover:bg-destructive/90 active:bg-destructive/90 disabled:opacity-40"
                    : "rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
                }
              >
                <Text
                  class={
                    meta.danger
                      ? "text-xs font-semibold text-white"
                      : "text-xs font-semibold text-primary-foreground"
                  }
                >
                  {running() ? "处理中…" : meta.confirm}
                </Text>
              </Button>
            </View>
          </ContentDialog>
        );
      }}
    </View>
  );
}
