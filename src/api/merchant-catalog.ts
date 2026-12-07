import { API_PREFIX, request } from "./client";
import type { CategoryAttribute, MerchantBrandOption } from "./types";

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

/** 类目参数 + 选项；只返回该类目定义的参数。 */
export async function listMerchantCategoryAttributes(
  categoryId: string,
): Promise<CategoryAttribute[]> {
  const envelope = await request<CategoryAttribute[]>(
    `${API_PREFIX}/merchant/categories/${categoryId}/attributes`,
  );

  return envelope.data ?? [];
}
