import { API_PREFIX, request } from "./client";
import type {
  CategoryAttribute,
  CategoryNode,
  MerchantBrandOption,
  SpecGroupOption,
} from "./types";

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

/** 规格组 + 规格值；新增 SKU 时用来选组合。 */
export async function listMerchantSpecGroups(): Promise<SpecGroupOption[]> {
  const envelope = await request<SpecGroupOption[]>(
    `${API_PREFIX}/merchant/spec-groups`,
  );

  return envelope.data ?? [];
}

/** 有效类目树；只有叶子类目能用于创建商品。 */
export async function listMerchantCategories(): Promise<CategoryNode[]> {
  const envelope = await request<CategoryNode[]>(
    `${API_PREFIX}/merchant/categories`,
  );

  return envelope.data ?? [];
}
