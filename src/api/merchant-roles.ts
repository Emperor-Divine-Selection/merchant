import { API_PREFIX, request } from "./client";
import type { MerchantRole } from "./types";

/** 本店角色组：内置 owner + 自建组。 */
export async function listMerchantRoles(): Promise<MerchantRole[]> {
  const envelope = await request<MerchantRole[]>(
    `${API_PREFIX}/merchant/roles`,
  );

  return envelope.data ?? [];
}
