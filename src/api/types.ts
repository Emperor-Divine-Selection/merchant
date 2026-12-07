export interface Meta {
  total?: number;
  page?: number;
  page_size?: number;
}

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T | null;
  meta: Meta;
  trace_id: string;
}

export interface MerchantMe {
  id: string;
  username: string;
  email: string;
  role: "merchant";
  nickname: string;
  avatar_url: string;
  shop_id: string;
  shop_name: string;
  permissions: string[];
  must_change_password: boolean;
}

export interface MerchantShop {
  id: string;
  name: string;
  description: string;
  logo_url: string;
  status: "active" | "frozen" | "unspecified";
  created_at: string;
  updated_at: string;
}

export type ProductStatus = "draft" | "on_sale" | "off_shelf";

export type ProductStatusFilter = ProductStatus | "";

export interface MerchantProduct {
  id: string;
  name: string;
  subtitle: string;
  status: ProductStatus;
  archived: boolean;
  cover_image_url: string;
  min_price_cents: number;
  max_price_cents: number;
  sku_count: number;
  created_at: string;
  updated_at: string;
}

export interface MerchantProductList {
  items: MerchantProduct[];
  meta: Meta;
}

export interface ListMerchantProductsQuery {
  status?: ProductStatusFilter;
  archived?: boolean;
  keyword?: string;
  page?: number;
  page_size?: number;
}
