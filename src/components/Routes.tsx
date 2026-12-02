import { NavPage, NavStack, type NavStackState } from "nsh/base";

import type { MerchantMe } from "../api/types";
import { Dashboard } from "../pages/Dashboard";
import type { Route } from "../router/routes";

export function Routes(props: { nav: NavStackState<Route>; user: MerchantMe }) {
  return (
    <NavStack state={props.nav} class="flex-1">
      {(route) => {
        if (route.name === "dashboard") {
          return (
            <NavPage class="flex-1">
              <Dashboard user={props.user} />
            </NavPage>
          );
        }

        return null;
      }}
    </NavStack>
  );
}
