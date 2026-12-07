import { NavPage, NavStack, type NavStackState } from "nsh/base";

import { Account } from "../pages/Account";
import { AuditLogs } from "../pages/AuditLogs";
import { Dashboard } from "../pages/Dashboard";
import { ProductCreate } from "../pages/ProductCreate";
import { ProductDetail } from "../pages/ProductDetail";
import { ProductEdit } from "../pages/ProductEdit";
import { Products } from "../pages/Products";
import { Roles } from "../pages/Roles";
import { Shop } from "../pages/Shop";
import { Staff } from "../pages/Staff";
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

        if (route.name === "shop") {
          return (
            <NavPage class="flex-1" animation="none">
              <Shop />
            </NavPage>
          );
        }

        if (route.name === "products") {
          return (
            <NavPage class="flex-1" animation="none">
              <Products
                onOpen={(productId) =>
                  props.nav.push({ name: "product", productId })
                }
                onCreate={() => props.nav.push({ name: "product-create" })}
              />
            </NavPage>
          );
        }

        if (route.name === "product-create") {
          return (
            <NavPage class="flex-1" animation="none">
              <ProductCreate
                onCreated={(productId) =>
                  props.nav.setRoutes([
                    { name: "products" },
                    { name: "product", productId },
                  ])
                }
              />
            </NavPage>
          );
        }

        if (route.name === "product") {
          return (
            <NavPage class="flex-1" animation="none">
              <ProductDetail
                productId={route.productId}
                onEditProduct={() =>
                  props.nav.push({
                    name: "product-edit",
                    productId: route.productId,
                  })
                }
              />
            </NavPage>
          );
        }

        if (route.name === "product-edit") {
          return (
            <NavPage class="flex-1" animation="none">
              <ProductEdit productId={route.productId} />
            </NavPage>
          );
        }

        if (route.name === "staff") {
          return (
            <NavPage class="flex-1" animation="none">
              <Staff />
            </NavPage>
          );
        }

        if (route.name === "roles") {
          return (
            <NavPage class="flex-1" animation="none">
              <Roles />
            </NavPage>
          );
        }

        if (route.name === "audit-logs") {
          return (
            <NavPage class="flex-1" animation="none">
              <AuditLogs />
            </NavPage>
          );
        }

        return (
          <NavPage class="flex-1" animation="none">
            <Dashboard
              onNavigate={(route) => props.nav.setRoutes([route])}
            />
          </NavPage>
        );
      }}
    </NavStack>
  );
}
