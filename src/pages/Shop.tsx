import { effect, Picker, resource, Scroll, signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../api/client";
import {
  fetchMerchantShop,
  updateMerchantShopDescription,
  uploadMerchantShopLogo,
} from "../api/merchant-shop";
import type { MerchantShop } from "../api/types";
import { EntityAvatar } from "../components/EntityAvatar";
import { ListError } from "../components/list/ListError";
import { StatusPill, type StatusTone } from "../components/StatusPill";
import { auth } from "../stores/auth";
import { toast } from "../stores/toast";
import { apiErrorMessage } from "../utils/api-error";
import { formatDateTime } from "../utils/format";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_DESCRIPTION_CHARS = 500;

function charCount(value: string): number {
  return Array.from(value).length;
}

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

export function Shop() {
  const shop = resource(() => fetchMerchantShop());
  const description = signal("");
  const saving = signal(false);
  const saveError = signal<string | null>(null);
  const logoUploading = signal(false);
  const logoError = signal<string | null>(null);

  effect(() => {
    const data = shop();
    if (data !== undefined) {
      description.set(data.description);
    }
  });

  const canEdit = () => auth.hasPermission("shop.profile.edit");
  const canManageLogo = () => auth.hasPermission("shop.logo.manage");

  const dirty = () => {
    const data = shop();
    return data !== undefined && description() !== data.description;
  };

  async function saveDescription() {
    if (saving() || !dirty()) {
      return;
    }

    if (charCount(description()) > MAX_DESCRIPTION_CHARS) {
      saveError.set("店铺简介最多 500 个字符");
      return;
    }

    saving.set(true);
    saveError.set(null);

    try {
      const updated = await updateMerchantShopDescription(description());
      shop.mutate(updated);
      description.set(updated.description);
      toast.success("店铺资料已更新");
    } catch (failure) {
      saveError.set(
        apiErrorMessage(failure, "保存店铺资料失败", {
          1003: "店铺简介最多 500 个字符",
          1005: "没有权限修改店铺资料",
        }),
      );
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      saving.set(false);
    }
  }

  async function chooseLogo() {
    if (logoUploading()) {
      return;
    }

    logoError.set(null);

    let picked;
    try {
      picked = await Picker.pickImages({
        multiple: false,
        maxDimension: 1024,
        quality: 0.9,
      });
    } catch {
      logoError.set("无法打开图片选择器");
      return;
    }

    const image = picked[0];
    if (image === undefined) {
      return;
    }

    if (image.file.size > MAX_LOGO_BYTES) {
      logoError.set("图片不能超过 5 MB");
      return;
    }

    logoUploading.set(true);
    try {
      const url = await uploadMerchantShopLogo(image.file);
      const current = shop();
      if (current !== undefined) {
        shop.mutate({ ...current, logo_url: url });
      }
      toast.success("店铺 logo 已更新");
    } catch (failure) {
      logoError.set(
        apiErrorMessage(failure, "logo 上传失败", {
          1003: "图片格式或大小不符合要求",
          1005: "没有权限修改店铺 logo",
        }),
      );
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      logoUploading.set(false);
    }
  }

  return (
    <View class="w-full flex-1 gap-5 bg-background p-6">
      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          店铺
        </Text>
        <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
          店铺资料
        </Text>
        <Text class="text-xs text-muted-foreground">
          维护店铺简介与 logo；店名由平台维护
        </Text>
      </View>

      <Scroll class="flex-1">
        {() => {
          if (shop.loading() && shop() === undefined) {
            return (
              <View class="min-h-[360px] items-center justify-center">
                <Text class="text-sm text-muted-foreground">
                  正在读取店铺资料…
                </Text>
              </View>
            );
          }

          if (shop.error()) {
            return (
              <ListError
                message={apiErrorMessage(shop.error(), "店铺资料加载失败", {
                  1005: "没有权限查看店铺资料",
                })}
                onRetry={() => shop.refetch()}
              />
            );
          }

          const data = shop();
          if (data === undefined) {
            return null;
          }

          const meta = statusMeta(data.status);

          return (
            <View class="gap-5 pb-2">
              <View class="flex-row items-center justify-between rounded-xl border border-border bg-card px-6 py-5">
                <View class="flex-row items-center gap-4">
                  <EntityAvatar
                    name={data.name}
                    url={data.logo_url}
                    class="h-16 w-16"
                    fallbackClass="text-xl"
                  />

                  <View class="gap-1">
                    <View class="flex-row items-center gap-2">
                      <Text class="text-xl font-semibold text-foreground">
                        {data.name}
                      </Text>
                      <StatusPill tone={meta.tone} label={meta.label} />
                    </View>
                    <Text class="font-mono text-xs text-muted-foreground">
                      SHOP ID · {data.id}
                    </Text>
                    <Text class="text-[11px] text-muted-foreground">
                      创建于 {formatDateTime(data.created_at)} · 更新于{" "}
                      {formatDateTime(data.updated_at)}
                    </Text>
                  </View>
                </View>

                {() =>
                  canManageLogo() ? (
                    <View class="items-end gap-1.5">
                      <Button
                        testID="shop-upload-logo"
                        onPress={chooseLogo}
                        disabled={logoUploading()}
                        busy={logoUploading()}
                        class="rounded-md border border-border bg-background px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
                      >
                        <Text class="text-xs text-foreground">
                          {logoUploading() ? "上传中…" : "上传 logo"}
                        </Text>
                      </Button>
                      {() =>
                        logoError() === null ? null : (
                          <Text class="text-[11px] text-destructive">
                            {logoError()}
                          </Text>
                        )
                      }
                    </View>
                  ) : null
                }
              </View>

              <View class="gap-4 rounded-xl border border-border bg-card p-5">
                <View class="gap-0.5">
                  <Text class="text-sm font-medium text-foreground">
                    店铺简介
                  </Text>
                  <Text class="text-[11px] text-muted-foreground">
                    会展示在店铺页；最多 500 个字符，留空则不展示
                  </Text>
                </View>

                <Input
                  testID="shop-description"
                  multiline
                  value={description()}
                  onChange={({ value }) => description.set(value)}
                  readonly={!canEdit()}
                  maxLength={MAX_DESCRIPTION_CHARS}
                  placeholder="介绍一下你的店铺"
                  class="min-h-[140px] rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
                />

                {() =>
                  saveError() === null ? null : (
                    <Text class="text-xs text-destructive">
                      {saveError()}
                    </Text>
                  )
                }

                <View class="flex-row items-center justify-between border-t border-border pt-4">
                  <Text class="text-[11px] text-muted-foreground">
                    {charCount(description())} / {MAX_DESCRIPTION_CHARS}
                  </Text>

                  {() =>
                    canEdit() ? (
                      <Button
                        testID="shop-save-description"
                        onPress={saveDescription}
                        disabled={!dirty() || saving()}
                        busy={saving()}
                        class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
                      >
                        <Text class="text-xs font-semibold text-primary-foreground">
                          {saving() ? "保存中…" : "保存简介"}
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
            </View>
          );
        }}
      </Scroll>
    </View>
  );
}
