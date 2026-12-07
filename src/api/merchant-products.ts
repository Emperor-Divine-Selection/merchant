import { API_PREFIX, request } from "./client";
import type {
  ListMerchantProductsQuery,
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
