import { BuildingStore, LayoutDashboard } from "nsh-icon-tabler";

import type { Route } from "./routes";

export type NavItem = {
  key: string;
  label: string;
  route: Route;
  icon: string;
  permission?: string;
};

export type NavGroup = {
  key: string;
  label: string;
  items: NavItem[];
};

/** 只放已经实现页面的入口；没有页面的域先不建空菜单。 */
export const NAV_GROUPS: NavGroup[] = [
  {
    key: "shop",
    label: "店铺",
    items: [
      {
        key: "dashboard",
        label: "店铺概览",
        route: { name: "dashboard" },
        icon: LayoutDashboard,
      },
      {
        key: "shop",
        label: "店铺资料",
        route: { name: "shop" },
        icon: BuildingStore,
        permission: "shop.profile.view",
      },
    ],
  },
];

export function groupForRoute(route: Route | undefined): NavGroup | undefined {
  if (route === undefined) {
    return undefined;
  }
  return NAV_GROUPS.find((group) =>
    group.items.some((item) => item.route.name === route.name),
  );
}
