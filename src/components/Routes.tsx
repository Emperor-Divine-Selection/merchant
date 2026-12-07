import { NavPage, NavStack, type NavStackState } from "nsh/base";

import { Account } from "../pages/Account";
import { Dashboard } from "../pages/Dashboard";
import type { Route } from "../router/routes";

export function Routes(props: { nav: NavStackState<Route> }) {
  return (
    <NavStack state={props.nav} class="flex-1">
      {(route) => {
        if (route.name === "account") {
          return (
            <NavPage class="flex-1" animation="none">
              <Account />
            </NavPage>
          );
        }

        return (
          <NavPage class="flex-1" animation="none">
            <Dashboard />
          </NavPage>
        );
      }}
    </NavStack>
  );
}
