import { mount, Text, View } from "nsh";

import { SetupPassword } from "./src/pages/SetupPassword";
import { location, startLocation } from "./src/router/location";
import { theme } from "./src/stores/theme";

function HomePlaceholder() {
  return (
    <View class="flex-1 items-center justify-center bg-background px-6">
      <Text class="text-sm text-muted-foreground">
        商户中心登录页正在建设中
      </Text>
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
        if (current.path === "/setup") {
          return <SetupPassword token={current.token} />;
        }
        return <HomePlaceholder />;
      }}
    </View>
  );
}

mount(App);
