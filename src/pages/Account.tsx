import { Picker, Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";

import { ApiError } from "../api/client";
import {
  deleteMerchantAvatar,
  updateMerchantNickname,
  uploadMerchantAvatar,
} from "../api/merchant-auth";
import { AccountHero } from "../components/account/AccountHero";
import { ProfilePanel } from "../components/account/ProfilePanel";
import { SecurityPanel } from "../components/account/SecurityPanel";
import { auth } from "../stores/auth";
import { toast } from "../stores/toast";
import { apiErrorMessage } from "../utils/api-error";

type AccountSection = "profile" | "security";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const SECTIONS: { key: AccountSection; label: string }[] = [
  { key: "profile", label: "基本资料" },
  { key: "security", label: "安全设置" },
];

/** 后端按 Unicode 字符计数，不用 JS 的 UTF-16 length。 */
function charCount(value: string): number {
  return Array.from(value).length;
}

export function Account() {
  const initialUser = auth.currentUser();

  const section = signal<AccountSection>("profile");
  const nickname = signal(initialUser?.nickname ?? "");

  const avatarUploading = signal(false);
  const avatarRemoving = signal(false);
  const confirmRemove = signal(false);
  const avatarError = signal<string | null>(null);

  const profileSaving = signal(false);
  const profileError = signal<string | null>(null);

  const user = () => auth.currentUser();

  const profileDirty = () =>
    nickname().trim() !== (user()?.nickname ?? "").trim();

  async function chooseAvatar() {
    if (avatarUploading() || avatarRemoving()) {
      return;
    }

    avatarError.set(null);

    let picked;
    try {
      picked = await Picker.pickImages({
        multiple: false,
        maxDimension: 1024,
        quality: 0.9,
      });
    } catch {
      avatarError.set("无法打开图片选择器");
      return;
    }

    const image = picked[0];
    if (image === undefined) {
      return;
    }

    if (image.file.size > MAX_AVATAR_BYTES) {
      avatarError.set("图片不能超过 5 MB");
      return;
    }

    avatarUploading.set(true);
    try {
      const url = await uploadMerchantAvatar(image.file);
      auth.patchUser({ avatar_url: url });
      toast.success("头像已更新");
    } catch (failure) {
      avatarError.set(apiErrorMessage(failure, "头像上传失败"));
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      avatarUploading.set(false);
    }
  }

  async function removeAvatar() {
    if (avatarUploading() || avatarRemoving()) {
      return;
    }

    avatarRemoving.set(true);
    avatarError.set(null);

    try {
      await deleteMerchantAvatar();
      auth.patchUser({ avatar_url: "" });
      confirmRemove.set(false);
      toast.success("头像已移除");
    } catch (failure) {
      avatarError.set(apiErrorMessage(failure, "移除头像失败"));
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      avatarRemoving.set(false);
    }
  }

  async function saveProfile() {
    if (profileSaving() || !profileDirty()) {
      return;
    }

    const value = nickname().trim();
    if (value.length > 0 && charCount(value) < 2) {
      profileError.set("昵称至少 2 个字符");
      return;
    }
    if (charCount(value) > 32) {
      profileError.set("昵称最多 32 个字符");
      return;
    }

    profileSaving.set(true);
    profileError.set(null);

    try {
      const saved = await updateMerchantNickname(value);
      auth.patchUser({ nickname: saved });
      nickname.set(saved);
      toast.success("昵称已更新");
    } catch (failure) {
      profileError.set(apiErrorMessage(failure, "昵称更新失败"));
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      profileSaving.set(false);
    }
  }

  return (
    <View class="w-full flex-1 gap-5 bg-background p-6">
      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          账号
        </Text>
        <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
          个人中心
        </Text>
        <Text class="text-xs text-muted-foreground">
          管理账号资料与登录安全
        </Text>
      </View>

      <Scroll class="flex-1">
        <View class="gap-5 pb-2">
          <AccountHero
            user={user}
            uploading={avatarUploading}
            removing={avatarRemoving}
            error={avatarError}
            onUpload={chooseAvatar}
            onRemove={() => confirmRemove.set(true)}
          />

          {() =>
            confirmRemove() ? (
              <View class="flex-row items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4">
                <Text class="text-sm text-foreground">
                  移除头像后将显示昵称首字，可以随时重新上传。
                </Text>
                <View class="flex-row items-center gap-2">
                  <Button
                    testID="account-cancel-remove-avatar"
                    onPress={() => confirmRemove.set(false)}
                    disabled={avatarRemoving()}
                    class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
                  >
                    <Text class="text-xs text-muted-foreground">取消</Text>
                  </Button>
                  <Button
                    testID="account-confirm-remove-avatar"
                    onPress={removeAvatar}
                    disabled={avatarRemoving()}
                    busy={avatarRemoving()}
                    class="rounded-md bg-destructive px-3 py-2 hover:bg-destructive/90 active:bg-destructive/90 disabled:opacity-40"
                  >
                    <Text class="text-xs font-semibold text-white">
                      {avatarRemoving() ? "移除中…" : "确认移除"}
                    </Text>
                  </Button>
                </View>
              </View>
            ) : null
          }

          <View class="flex-row items-stretch overflow-hidden rounded-xl border border-border bg-card">
            <View class="w-[180px] shrink-0 border-r border-border p-3">
              <Text class="px-3 pb-2 text-[10px] tracking-[0.2em] text-muted-foreground">
                账号设置
              </Text>

              <Each of={SECTIONS} key={(item) => item.key}>
                {(item) => (
                  <View
                    role="button"
                    testID={`account-section-${item().key}`}
                    accessibilityLabel={item().label}
                    onPress={() => section.set(item().key)}
                    class={
                      section() === item().key
                        ? "rounded-lg bg-muted px-3 py-2.5"
                        : "rounded-lg px-3 py-2.5 hover:bg-muted/60 active:bg-muted"
                    }
                  >
                    <Text
                      class={
                        section() === item().key
                          ? "text-sm font-medium text-foreground"
                          : "text-sm text-muted-foreground"
                      }
                    >
                      {item().label}
                    </Text>
                  </View>
                )}
              </Each>
            </View>

            <View class="flex-1">
              {() =>
                section() === "profile" ? (
                  <ProfilePanel
                    user={user}
                    nickname={nickname}
                    onNicknameChange={nickname.set}
                    dirty={profileDirty}
                    saving={profileSaving}
                    error={profileError}
                    onSave={saveProfile}
                  />
                ) : (
                  <SecurityPanel />
                )
              }
            </View>
          </View>
        </View>
      </Scroll>
    </View>
  );
}
