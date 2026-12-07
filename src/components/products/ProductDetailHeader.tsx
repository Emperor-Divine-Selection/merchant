import { Text, View } from "nsh";
import { Button } from "nsh/base";

import type { MerchantProductDetail } from "../../api/types";
import { StatusPill } from "../StatusPill";
import { ProductStatusBadge } from "./ProductStatusBadge";

export type ProductAction = "publish" | "off_shelf" | "archive" | "restore";

export function ProductDetailHeader(props: {
  detail: MerchantProductDetail;
  canEdit: boolean;
  canPublish: boolean;
  canOffShelf: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onEdit: () => void;
  onAction: (action: ProductAction) => void;
}) {
  const detail = props.detail;

  return (
    <View class="flex-row items-start justify-between gap-4 rounded-xl border border-border bg-card px-6 py-5">
      <View class="min-w-0 flex-1 gap-1">
        <Text class="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          {detail.category.name}
          {detail.brand ? ` / ${detail.brand.name}` : ""}
        </Text>
        <Text class="text-xl font-semibold text-foreground">{detail.name}</Text>
        {detail.subtitle ? (
          <Text class="text-sm text-muted-foreground">{detail.subtitle}</Text>
        ) : null}

        <View class="mt-1 flex-row flex-wrap items-center gap-1.5">
          <ProductStatusBadge status={detail.status} />
          {detail.archived ? <StatusPill tone="neutral" label="已归档" /> : null}
          {detail.forced_off_shelf ? (
            <StatusPill tone="danger" label="强制下架" />
          ) : null}
        </View>
      </View>

      <View class="flex-row items-center gap-2">
        {() =>
          !detail.archived && props.canEdit ? (
            <Button
              testID="product-edit"
              onPress={props.onEdit}
              class="rounded-md border border-border bg-background px-3 py-2 hover:bg-muted active:bg-muted"
            >
              <Text class="text-xs text-foreground">编辑资料</Text>
            </Button>
          ) : null
        }

        {() => {
          if (detail.archived) {
            if (!props.canRestore) {
              return null;
            }
            return (
              <Button
                testID="product-restore"
                onPress={() => props.onAction("restore")}
                class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
              >
                <Text class="text-xs font-semibold text-primary-foreground">
                  恢复商品
                </Text>
              </Button>
            );
          }

          return (
            <View class="flex-row items-center gap-2">
              {() => {
                if (!props.canOffShelf || detail.status !== "on_sale") {
                  return null;
                }
                return (
                  <Button
                    testID="product-off-shelf"
                    onPress={() => props.onAction("off_shelf")}
                    class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
                  >
                    <Text class="text-xs text-muted-foreground">下架</Text>
                  </Button>
                );
              }}

              {() => {
                if (
                  !props.canPublish ||
                  detail.status === "on_sale" ||
                  detail.forced_off_shelf
                ) {
                  return null;
                }
                return (
                  <Button
                    testID="product-publish"
                    onPress={() => props.onAction("publish")}
                    class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
                  >
                    <Text class="text-xs font-semibold text-primary-foreground">
                      上架
                    </Text>
                  </Button>
                );
              }}

              {() => {
                if (!props.canArchive) {
                  return null;
                }
                return (
                  <Button
                    testID="product-archive"
                    onPress={() => props.onAction("archive")}
                    class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 hover:bg-destructive/15 active:bg-destructive/20"
                  >
                    <Text class="text-xs text-destructive">归档</Text>
                  </Button>
                );
              }}
            </View>
          );
        }}
      </View>
    </View>
  );
}
