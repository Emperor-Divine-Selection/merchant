import { signal, Text, View } from "nsh";

import type { MerchantMe } from "../api/types";
import { TopBar } from "../components/TopBar";
import { auth } from "../stores/auth";

export function AppShell(props: { user: MerchantMe }) {
  const signingOut = signal(false);

  async function signOut() {
    if (signingOut()) {
      return;
    }

    signingOut.set(true);
    try {
      await auth.signOut();
    } finally {
      signingOut.set(false);
    }
  }

  return (
    <View class="flex-1 bg-background">
      <TopBar
        user={props.user}
        signingOut={signingOut()}
        onSignOut={signOut}
      />

      <View class="flex-1 items-center justify-center gap-2">
        <Text class="text-2xl font-semibold text-foreground">
          {props.user.shop_name}
        </Text>
        <Text class="text-sm text-muted-foreground">店铺空间正在建设中</Text>
      </View>
    </View>
  );
}
