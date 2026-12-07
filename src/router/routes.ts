export type Route =
  | { name: "dashboard" }
  | { name: "account" }
  | { name: "shop" }
  | { name: "products" }
  | { name: "product"; productId: string }
  | { name: "product-edit"; productId: string }
  | { name: "product-create" }
  | { name: "staff" }
  | { name: "roles" }
  | { name: "audit-logs" };

export function createInitialRoutes(): Route[] {
  return [{ name: "dashboard" }];
}

export function routeTitle(route: Route): string {
  if (route.name === "account") {
    return "账号资料";
  }
  if (route.name === "shop") {
    return "店铺资料";
  }
  if (route.name === "products") {
    return "商品列表";
  }
  if (route.name === "product") {
    return "商品详情";
  }
  if (route.name === "product-edit") {
    return "编辑商品";
  }
  if (route.name === "product-create") {
    return "新建商品";
  }
  if (route.name === "staff") {
    return "员工列表";
  }
  if (route.name === "roles") {
    return "角色组";
  }
  if (route.name === "audit-logs") {
    return "审计日志";
  }
  return "店铺概览";
}
