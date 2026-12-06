import { signal, View } from "nsh";
import { createNavStack, type NavStackState } from "nsh/base";

import type { MerchantMe } from "../api/types";
import { Routes } from "../components/Routes";
import { Sidebar } from "../components/Sidebar";
import { TopBar } from "../components/TopBar";
import {
  createInitialRoutes,
  routeTitle,
  type Route,
} from "../router/routes";
import { auth } from "../stores/auth";

function currentTitle(nav: NavStackState<Route>): string {
  const routes = nav.routes();
  const top = routes[routes.length - 1];
  return top ? routeTitle(top) : "";
}

export function AppShell(props: { user: MerchantMe }) {
  const nav = createNavStack<Route>(createInitialRoutes());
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
    <View class="flex-1 flex-row bg-background">
      <Sidebar
        user={props.user}
        signingOut={signingOut()}
        onHome={() => nav.popToRoot()}
        onSignOut={signOut}
      />

      <View class="flex-1">
        <TopBar
          title={currentTitle(nav)}
          groupLabel="店铺"
          canGoBack={nav.routes().length > 1}
          onBack={() => nav.pop()}
        />

        <Routes nav={nav} user={props.user} />
      </View>
    </View>
  );
}
