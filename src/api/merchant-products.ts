import { ApiError, API_PREFIX, request } from "./client";
import type {
  ListMerchantProductsQuery,
  MerchantProductDetail,
  MerchantProductList,
} from "./types";

function buildQuery(query: ListMerchantProductsQuery): string {
  const params: string[] = [];

  if (query.status) {
    params.push(`status=${encodeURIComponent(query.status)}`);
  }
  if (query.archived !== undefined) {
    params.push(`archived=${query.archived ? "true" : "false"}`);
  }
  if (query.keyword && query.keyword.trim() !== "") {
    params.push(`keyword=${encodeURIComponent(query.keyword.trim())}`);
  }
  if (query.page !== undefined) {
    params.push(`page=${query.page}`);
  }
  if (query.page_size !== undefined) {
    params.push(`page_size=${query.page_size}`);
  }

  return params.length === 0 ? "" : `?${params.join("&")}`;
}

export async function listMerchantProducts(
  query: ListMerchantProductsQuery = {},
): Promise<MerchantProductList> {
  const envelope = await request<{ items: MerchantProductList["items"] }>(
    `${API_PREFIX}/merchant/products${buildQuery(query)}`,
  );

  return {
    items: envelope.data?.items ?? [],
    meta: envelope.meta,
  };
}

export async function getMerchantProduct(
  productId: string,
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/products/${productId}`,
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "读取成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function publishMerchantProduct(productId: string): Promise<void> {
  await request<unknown>(
    `${API_PREFIX}/merchant/products/${productId}/publish`,
    { method: "POST" },
  );
}

export async function offShelfMerchantProduct(
  productId: string,
): Promise<void> {
  await request<unknown>(
    `${API_PREFIX}/merchant/products/${productId}/off-shelf`,
    { method: "POST" },
  );
}

export async function archiveMerchantProduct(
  productId: string,
): Promise<void> {
  await request<unknown>(
    `${API_PREFIX}/merchant/products/${productId}/archive`,
    { method: "POST" },
  );
}

export async function restoreMerchantProduct(
  productId: string,
): Promise<void> {
  await request<unknown>(
    `${API_PREFIX}/merchant/products/${productId}/restore`,
    { method: "POST" },
  );
}
