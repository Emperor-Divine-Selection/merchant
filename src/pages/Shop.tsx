import { effect, Picker, resource, Scroll, signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../api/client";
import {
  fetchMerchantShop,
  updateMerchantShop,
  uploadMerchantShopLogo,
} from "../api/merchant-shop";
import { FormField } from "../components/forms/FormBits";
import { ListError } from "../components/list/ListError";
import { ShopHero } from "../components/shop/ShopHero";
import { auth } from "../stores/auth";
import { toast } from "../stores/toast";
import { apiErrorMessage } from "../utils/api-error";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_DESCRIPTION_CHARS = 500;
const MAX_ADDRESS_CHARS = 255;

function charCount(value: string): number {
  return Array.from(value).length;
}

export function Shop() {
  const shop = resource(() => fetchMerchantShop());
  const description = signal("");
  const address = signal("");
  const saving = signal(false);
  const saveError = signal<string | null>(null);
  const logoUploading = signal(false);
  const logoError = signal<string | null>(null);

  effect(() => {
    const data = shop();
    if (data !== undefined) {
      description.set(data.description);
      address.set(data.address ?? "");
    }
  });

  const canEdit = () => auth.hasPermission("shop.profile.edit");
  const canManageLogo = () => auth.hasPermission("shop.logo.manage");

  const currentAddress = () => address().trim();

  const dirty = () => {
    const data = shop();
    if (data === undefined) {
      return false;
    }
    return (
      description() !== data.description ||
      currentAddress() !== (data.address ?? "")
    );
  };

  async function saveProfile() {
    if (saving() || !dirty()) {
      return;
    }

    const data = shop();
    if (data === undefined) {
      return;
    }

    if (charCount(description()) > MAX_DESCRIPTION_CHARS) {
      saveError.set("店铺简介最多 500 个字符");
      return;
    }
    if (charCount(currentAddress()) > MAX_ADDRESS_CHARS) {
      saveError.set("店铺地址最多 255 个字符");
      return;
    }

    const patch: { description?: string; address?: string } = {};
    if (description() !== data.description) {
      patch.description = description();
    }
    if (currentAddress() !== (data.address ?? "")) {
      patch.address = currentAddress();
    }

    saving.set(true);
    saveError.set(null);

    try {
      const updated = await updateMerchantShop(patch);
      shop.mutate(updated);
      description.set(updated.description);
      address.set(updated.address ?? "");
      toast.success("店铺资料已更新");
    } catch (failure) {
      saveError.set(
        apiErrorMessage(failure, "保存店铺资料失败", {
          1003: "店铺简介最多 500 个字符，地址最多 255 个字符",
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
          维护店铺地址、简介与 logo；店名由平台维护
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

          return (
            <View class="gap-5 pb-2">
              <ShopHero
                shop={data}
                canManageLogo={canManageLogo}
                uploading={logoUploading}
                error={logoError}
                onUpload={chooseLogo}
              />

              <View class="gap-4 rounded-xl border border-border bg-card p-5">
                <View class="gap-0.5">
                  <Text class="text-sm font-medium text-foreground">
                    地址与简介
                  </Text>
                  <Text class="text-[11px] text-muted-foreground">
                    会展示在店铺页；留空则不展示
                  </Text>
                </View>

                <FormField label="店铺地址" hint="最多 255 个字符">
                  <Input
                    testID="shop-address"
                    value={address()}
                    onChange={({ value }) => address.set(value)}
                    readonly={!canEdit()}
                    maxLength={MAX_ADDRESS_CHARS}
                    placeholder="例如：上海市黄浦区南京东路 100 号"
                    class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
                  />
                </FormField>

                <FormField label="店铺简介" hint="最多 500 个字符">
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
                </FormField>

                {() =>
                  saveError() === null ? null : (
                    <Text class="text-xs text-destructive">
                      {saveError()}
                    </Text>
                  )
                }

                <View class="flex-row items-center justify-between border-t border-border pt-4">
                  <Text class="text-[11px] text-muted-foreground">
                    地址 {charCount(address())} / {MAX_ADDRESS_CHARS} · 简介{" "}
                    {charCount(description())} / {MAX_DESCRIPTION_CHARS}
                  </Text>

                  {() =>
                    canEdit() ? (
                      <Button
                        testID="shop-save-profile"
                        onPress={saveProfile}
                        disabled={!dirty() || saving()}
                        busy={saving()}
                        class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
                      >
                        <Text class="text-xs font-semibold text-primary-foreground">
                          {saving() ? "保存中…" : "保存资料"}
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
