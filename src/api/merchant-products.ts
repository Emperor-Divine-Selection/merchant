import { ApiError, API_PREFIX, request } from "./client";
import type {
  ListMerchantProductsQuery,
  MerchantProductAttributeInput,
  MerchantProductCreateInput,
  MerchantProductDetail,
  MerchantProductImageInput,
  MerchantProductList,
  MerchantProductUpdateInput,
  MerchantSkuCreateInput,
  MerchantSkuPriceInput,
  MerchantSkuUpdateInput,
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

export async function updateMerchantProduct(
  productId: string,
  input: MerchantProductUpdateInput,
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/products/${productId}`,
    {
      method: "PATCH",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回商品详情");
  }

  return envelope.data;
}

/** 上传商品图：原始图片字节，返回 key 和公开 URL。 */
export async function uploadMerchantProductImage(
  file: File,
): Promise<{ image_key: string; image_url: string }> {
  const bytes = await file.arrayBuffer();

  const envelope = await request<{ image_key: string; image_url: string }>(
    `${API_PREFIX}/merchant/products/images`,
    {
      method: "POST",
      rawBody: bytes,
      contentType: file.type || "application/octet-stream",
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "上传成功但没有返回图片地址");
  }

  return envelope.data;
}

export async function replaceMerchantProductImages(
  productId: string,
  images: MerchantProductImageInput[],
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/products/${productId}/images`,
    {
      method: "PUT",
      body: { images },
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function replaceMerchantProductAttributes(
  productId: string,
  attributes: MerchantProductAttributeInput[],
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/products/${productId}/attributes`,
    {
      method: "PATCH",
      body: { attributes },
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function updateMerchantSku(
  skuId: string,
  input: MerchantSkuUpdateInput,
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/skus/${skuId}`,
    {
      method: "PATCH",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function updateMerchantSkuPrice(
  skuId: string,
  input: MerchantSkuPriceInput,
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/skus/${skuId}/price`,
    {
      method: "PATCH",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function addMerchantProductSku(
  productId: string,
  input: MerchantSkuCreateInput,
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/products/${productId}/skus`,
    {
      method: "POST",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "创建成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function deleteMerchantSku(
  skuId: string,
): Promise<MerchantProductDetail> {
  const envelope = await request<MerchantProductDetail>(
    `${API_PREFIX}/merchant/skus/${skuId}`,
    { method: "DELETE" },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "删除成功但没有返回商品详情");
  }

  return envelope.data;
}

export async function createMerchantProduct(
  input: MerchantProductCreateInput,
): Promise<{ id: string }> {
  const envelope = await request<{ id: string }>(
    `${API_PREFIX}/merchant/products`,
    {
      method: "POST",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "创建成功但没有返回商品编号");
  }

  return envelope.data;
}
