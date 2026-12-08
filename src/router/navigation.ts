import {
  BuildingStore,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShieldLock,
  Users,
} from "nsh-icon-tabler";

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
  {
    key: "product",
    label: "商品",
    items: [
      {
        key: "products",
        label: "商品列表",
        route: { name: "products" },
        icon: Package,
        permission: "product.view",
      },
    ],
  },
  {
    key: "staff",
    label: "员工",
    items: [
      {
        key: "staff",
        label: "员工列表",
        route: { name: "staff" },
        icon: Users,
        permission: "staff.view",
      },
      {
        key: "roles",
        label: "角色组",
        route: { name: "roles" },
        icon: ShieldLock,
        permission: "staff.role.manage",
      },
    ],
  },
  {
    key: "audit",
    label: "审计",
    items: [
      {
        key: "audit-logs",
        label: "审计日志",
        route: { name: "audit-logs" },
        icon: ClipboardList,
        permission: "audit.view",
      },
    ],
  },
];

export function groupForRoute(route: Route | undefined): NavGroup | undefined {
  if (route === undefined) {
    return undefined;
  }
  if (
    route.name === "product" ||
    route.name === "product-edit" ||
    route.name === "product-create"
  ) {
    return NAV_GROUPS.find((group) => group.key === "product");
  }
  return NAV_GROUPS.find((group) =>
    group.items.some((item) => item.route.name === route.name),
  );
}

/** 侧栏高亮用的导航 key：商品详情 / 编辑 / 新建都归到商品列表。 */
export function navKeyForRoute(route: Route | undefined): Route["name"] {
  if (route === undefined) {
    return "dashboard";
  }
  if (
    route.name === "product" ||
    route.name === "product-edit" ||
    route.name === "product-create"
  ) {
    return "products";
  }
  return route.name;
}
