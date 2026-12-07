export type Route =
  | { name: "dashboard" }
  | { name: "account" };

export function createInitialRoutes(): Route[] {
  return [{ name: "dashboard" }];
}

export function routeTitle(route: Route): string {
  if (route.name === "account") {
    return "账号资料";
  }
  return "店铺概览";
}
