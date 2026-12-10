import { Text, View } from "nsh";
import { Button } from "nsh/base";

import type { MerchantShop } from "../../api/types";
import { formatDateTime } from "../../utils/format";
import { EntityAvatar } from "../EntityAvatar";
import { StatusPill, type StatusTone } from "../StatusPill";

function statusMeta(status: MerchantShop["status"]): {
  tone: StatusTone;
  label: string;
} {
  if (status === "active") {
    return { tone: "success", label: "正常" };
  }
  if (status === "frozen") {
    return { tone: "danger", label: "已冻结" };
  }
  return { tone: "neutral", label: "未知" };
}

export function ShopHero(props: {
  shop: MerchantShop;
  canManageLogo: () => boolean;
  uploading: () => boolean;
  error: () => string | null;
  onUpload: () => void;
}) {
  const meta = statusMeta(props.shop.status);

  return (
    <View class="flex-row flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-6 py-5">
      <View class="flex-row items-center gap-4">
        <EntityAvatar
          name={props.shop.name}
          url={props.shop.logo_url}
          class="h-16 w-16"
          fallbackClass="text-xl"
        />

        <View class="gap-1">
          <View class="flex-row items-center gap-2">
            <Text class="text-xl font-semibold text-foreground">
              {props.shop.name}
            </Text>
            <StatusPill tone={meta.tone} label={meta.label} />
          </View>
          <Text class="text-[11px] text-muted-foreground">
            创建于 {formatDateTime(props.shop.created_at)} · 更新于{" "}
            {formatDateTime(props.shop.updated_at)}
          </Text>
        </View>
      </View>

      {() =>
        props.canManageLogo() ? (
          <View class="items-end gap-1.5" style={{ marginLeft: "auto" }}>
            <Button
              testID="shop-upload-logo"
              onPress={props.onUpload}
              disabled={props.uploading()}
              busy={props.uploading()}
              class="rounded-md border border-border bg-background px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
            >
              <Text class="text-xs text-foreground">
                {props.uploading() ? "上传中…" : "上传 logo"}
              </Text>
            </Button>
            <Text class="text-[10px] text-muted-foreground">
              PNG / JPG · ≤5 MB · 建议 512×512
            </Text>
            {() =>
              props.error() === null ? null : (
                <Text class="text-[11px] text-destructive">
                  {props.error()}
                </Text>
              )
            }
          </View>
        ) : null
      }
    </View>
  );
}
