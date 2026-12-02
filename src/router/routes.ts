export type Route = { name: "dashboard" };

export function createInitialRoutes(): Route[] {
  return [{ name: "dashboard" }];
}

export function routeTitle(route: Route): string {
  return route.name === "dashboard" ? "店铺概览" : "";
}
