import type { MerchantMe } from "../api/types";

/** 昵称空串时回退到用户名。 */
export function displayName(user: MerchantMe): string {
  return user.nickname.trim() || user.username;
}

/** `permissions` 含 `*` 的是店主，其余是员工。 */
export function roleLabel(user: MerchantMe): string {
  return user.permissions.includes("*") ? "店主" : "员工";
}
