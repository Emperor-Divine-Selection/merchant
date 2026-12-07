export type Route =
  | { name: "dashboard" }
  | { name: "account" }
  | { name: "shop" }
  | { name: "products" };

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
  return "店铺概览";
}
