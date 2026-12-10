import { ApiError, API_PREFIX, request } from "./client";
import type { MerchantShop } from "./types";

/** 读取本店资料。店名由平台维护，商家只能改简介和 logo。 */
export async function fetchMerchantShop(): Promise<MerchantShop> {
  const envelope = await request<MerchantShop>(
    `${API_PREFIX}/merchant/shop`,
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "读取成功但没有返回店铺资料");
  }

  return envelope.data;
}

/** 只改传了的字段：空串表示清空，缺省表示不改，后端会 trim。 */
export async function updateMerchantShop(patch: {
  description?: string;
  address?: string;
}): Promise<MerchantShop> {
  const envelope = await request<MerchantShop>(
    `${API_PREFIX}/merchant/shop`,
    {
      method: "PATCH",
      body: patch,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回店铺资料");
  }

  return envelope.data;
}

/** 上传店铺 logo：原始图片字节，不是 multipart。 */
export async function uploadMerchantShopLogo(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();

  const envelope = await request<{ logo_url: string }>(
    `${API_PREFIX}/merchant/shop/logo`,
    {
      method: "POST",
      rawBody: bytes,
      contentType: file.type || "application/octet-stream",
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "上传成功但没有返回 logo 地址");
  }

  return envelope.data.logo_url;
}
