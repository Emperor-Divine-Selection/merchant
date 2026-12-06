import { mount, Text, View } from "nsh";

import { ToastHost } from "./src/components/ToastHost";
import { AppShell } from "./src/layouts/AppShell";
import { ForcePasswordChange } from "./src/pages/ForcePasswordChange";
import { Login } from "./src/pages/Login";
import { SetupPassword } from "./src/pages/SetupPassword";
import { location, startLocation } from "./src/router/location";
import { auth } from "./src/stores/auth";
import { theme } from "./src/stores/theme";

function Splash() {
  return (
    <View class="flex-1 items-center justify-center bg-background">
      <Text class="text-muted-foreground">正在连接商户终端…</Text>
    </View>
  );
}

function ErrorScreen(props: { onRetry: () => void }) {
  return (
    <View class="flex-1 items-center justify-center gap-4 bg-background">
      <Text class="text-foreground">无法连接商户服务</Text>
      <Text class="text-sm text-muted-foreground">
        请确认 gateway 已启动后重试
      </Text>
      <View
        role="button"
        onPress={props.onRetry}
        class="rounded-(--radius) bg-primary px-4 py-2 active:bg-primary/90"
      >
        <Text class="text-primary-foreground">重试</Text>
      </View>
    </View>
  );
}

function App() {
  void theme.init();
  startLocation();

  return (
    <View class="flex-1">
      {() => {
        const current = location();

        // 设密是公开入口，优先于登录态
        if (current.path === "/setup") {
          return <SetupPassword token={current.token} />;
        }

        if (auth.me.error()) {
          return <ErrorScreen onRetry={() => auth.refresh()} />;
        }

        const state = auth.session();

        if (state === "loading") {
          return <Splash />;
        }

        if (state === "anonymous") {
          return <Login />;
        }

        if (state === "password-change") {
          return <ForcePasswordChange />;
        }

        const user = auth.currentUser();
        if (user === null) {
          return <Login />;
        }

        return <AppShell user={user} />;
      }}

      <ToastHost />
    </View>
  );
}

mount(App);
