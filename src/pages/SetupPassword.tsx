import { signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";
import { Icon } from "nsh-icon";
import { Moon, Sparkles, Sun } from "nsh-icon-tabler";

import { ApiError } from "../api/client";
import { setupPassword } from "../api/merchant-auth";
import { go } from "../router/location";
import { theme } from "../stores/theme";

/** 后端按 Unicode 字符计数，不用 JS 的 UTF-16 length。 */
function charCount(value: string): number {
  return Array.from(value).length;
}

function setupErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 1006) {
      return "邀请链接已失效或已被使用，请联系运营重新发送邀请";
    }
    if (error.code === 1003) {
      return error.message || "密码不符合要求";
    }
    if (error.code === 5000) {
      return error.message || "服务暂时不可用，请稍后重试";
    }
  }
  return "设置密码失败，请检查商户服务是否启动";
}

function MissingToken() {
  return (
    <View class="w-full max-w-[420px] gap-4 rounded-2xl border border-border bg-card p-8">
      <Text class="text-sm text-destructive">邀请链接缺少 token</Text>
      <Text class="text-sm leading-6 text-muted-foreground">
        请从邀请邮件重新打开链接。如果链接已过期，联系运营重新发送邀请。
      </Text>
    </View>
  );
}

function SuccessPanel() {
  return (
    <View class="items-center gap-4">
      <Icon icon={Sparkles} size={20} class="text-primary" />
      <Text class="text-lg font-semibold text-foreground">密码已设置</Text>
      <Text class="text-center text-sm leading-6 text-muted-foreground">
        正在前往登录页，请用刚才设置的密码登录。
      </Text>
      <Button
        onPress={() => go("/login")}
        class="items-center rounded-lg bg-primary px-4 py-3 active:bg-primary/90"
      >
        <Text class="text-sm font-semibold tracking-[0.2em] text-primary-foreground">
          前往登录
        </Text>
      </Button>
    </View>
  );
}

export function SetupPassword(props: { token: string | null }) {
  const password = signal("");
  const confirm = signal("");
  const submitting = signal(false);
  const error = signal<string | null>(null);
  const done = signal(false);

  async function submit() {
    if (submitting() || done()) {
      return;
    }

    const token = props.token;
    if (token === null || token === "") {
      error.set("邀请链接缺少 token");
      return;
    }

    const value = password();
    if (charCount(value) < 8) {
      error.set("密码至少需要 8 个字符");
      return;
    }

    if (value !== confirm()) {
      error.set("两次输入的密码不一致");
      return;
    }

    submitting.set(true);
    error.set(null);

    try {
      await setupPassword(token, value);
      done.set(true);
      // 成功不自动登录：给用户看清提示，再回到登录页
      setTimeout(() => go("/login"), 1500);
    } catch (failure) {
      error.set(setupErrorMessage(failure));
    } finally {
      submitting.set(false);
    }
  }

  return (
    <View class="relative flex-1 items-center justify-center overflow-hidden bg-background px-6">
      <View
        style={{ pointerEvents: "none" }}
        class="absolute inset-0 items-center justify-center opacity-40"
      >
        <View class="h-[620px] w-[620px] rounded-full border border-border" />
        <View class="absolute h-[460px] w-[460px] rounded-full border border-primary" />
        <View class="absolute h-[300px] w-[300px] rotate-45 border border-accent" />
        <View class="absolute h-[8px] w-[8px] rounded-full bg-primary" />
      </View>

      <View class="absolute right-4 top-4">
        <Button
          onPress={() => theme.toggle()}
          class="rounded-md border border-border bg-card px-3 py-1.5 active:bg-muted"
        >
          <View class="flex-row items-center gap-1.5">
            <Icon
              icon={theme.mode() === "dark" ? Sun : Moon}
              size={14}
              class="text-muted-foreground"
            />
            <Text class="text-xs text-muted-foreground">
              {theme.mode() === "dark" ? "白昼" : "夜间"}
            </Text>
          </View>
        </Button>
      </View>

      {props.token === null || props.token === "" ? (
        <MissingToken />
      ) : (
        <View class="w-full max-w-[420px] gap-6 rounded-2xl border border-border bg-card p-8">
          <View class="items-center gap-2">
            <Text class="text-[11px] uppercase tracking-[0.5em] text-muted-foreground">
              runeshop
            </Text>
            <Text class="text-3xl font-semibold tracking-[0.2em] text-foreground">
              ARCANA
            </Text>
            <Text class="text-xs tracking-[0.3em] text-primary">
              MERCHANT CENTER
            </Text>
            <View class="mt-2 flex-row items-center gap-2">
              <View class="h-px w-10 bg-border" />
              <Icon icon={Sparkles} size={12} class="text-accent" />
              <View class="h-px w-10 bg-border" />
            </View>
          </View>

          {done() ? (
            <SuccessPanel />
          ) : (
            <>
              <View class="gap-4">
                <View class="gap-1.5">
                  <Text class="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    新密码
                  </Text>
                  <Input
                    value={password()}
                    onChange={({ value }) => password.set(value)}
                    masked
                    placeholder="至少 8 个字符"
                    autoComplete="new-password"
                    returnKeyType="next"
                    class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
                  />
                </View>

                <View class="gap-1.5">
                  <Text class="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    确认密码
                  </Text>
                  <Input
                    value={confirm()}
                    onChange={({ value }) => confirm.set(value)}
                    masked
                    placeholder="再输入一次"
                    autoComplete="new-password"
                    returnKeyType="go"
                    onSubmit={submit}
                    class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
                  />
                </View>
              </View>

              {error() !== null ? (
                <Text class="text-sm text-destructive">{error()}</Text>
              ) : null}

              <Button
                onPress={submit}
                disabled={submitting()}
                busy={submitting()}
                class="items-center rounded-lg bg-primary px-4 py-3 active:bg-primary/90 disabled:opacity-50"
              >
                <Text class="text-sm font-semibold tracking-[0.2em] text-primary-foreground">
                  {submitting() ? "设置中…" : "设置密码"}
                </Text>
              </Button>
            </>
          )}
        </View>
      )}
    </View>
  );
}
