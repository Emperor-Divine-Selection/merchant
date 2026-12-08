import { signal, View } from "nsh";
import { createNavStack, type NavStackState } from "nsh/base";

import { Routes } from "../components/Routes";
import { Sidebar } from "../components/Sidebar";
import { TopBar } from "../components/TopBar";
import { groupForRoute, navKeyForRoute } from "../router/navigation";
import {
  createInitialRoutes,
  routeTitle,
  type Route,
} from "../router/routes";
import { auth } from "../stores/auth";

function currentRoute(nav: NavStackState<Route>): Route | undefined {
  const routes = nav.routes();
  return routes[routes.length - 1];
}

function currentTitle(nav: NavStackState<Route>): string {
  const route = currentRoute(nav);
  return route ? routeTitle(route) : "";
}

export function AppShell() {
  const nav = createNavStack<Route>(createInitialRoutes());
  const signingOut = signal(false);
  const user = () => auth.currentUser();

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

  function openAccount() {
    if (currentRoute(nav)?.name === "account") {
      return;
    }
    nav.push({ name: "account" });
  }

  return (
    <View class="flex-1 flex-row bg-background">
      <Sidebar
        active={navKeyForRoute(currentRoute(nav))}
        user={user}
        signingOut={signingOut()}
        onNavigate={(route) => nav.setRoutes([route])}
        onOpenAccount={openAccount}
        onSignOut={signOut}
      />

      <View class="flex-1">
        <TopBar
          title={currentTitle(nav)}
          groupLabel={groupForRoute(currentRoute(nav))?.label}
          canGoBack={nav.routes().length > 1}
          onBack={() => nav.pop()}
        />

        <Routes nav={nav} />
      </View>
    </View>
  );
}
