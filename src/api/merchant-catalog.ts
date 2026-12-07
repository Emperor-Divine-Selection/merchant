import { API_PREFIX, request } from "./client";
import type { MerchantBrandOption } from "./types";

/** 商家端品牌字典：只返回 active 品牌，最多 100 条一页。 */
export async function listMerchantBrands(
  page = 1,
  pageSize = 100,
): Promise<MerchantBrandOption[]> {
  const envelope = await request<MerchantBrandOption[]>(
    `${API_PREFIX}/merchant/brands?status=active&page=${page}&page_size=${pageSize}`,
  );

  return envelope.data ?? [];
}
