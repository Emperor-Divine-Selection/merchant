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
  address: string;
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

export interface ProductCategoryRef {
  id: string;
  name: string;
}

export interface ProductBrandRef {
  id: string;
  name: string;
}

export interface ProductImage {
  image_key: string;
  image_url: string;
  sort_order: number;
  is_cover: boolean;
}

export interface ProductSpecValue {
  group_id: string;
  group_name: string;
  value_id: string;
  value: string;
}

export interface ProductSku {
  id: string;
  sku_code: string;
  spec_values: ProductSpecValue[];
  price_cents: number;
  original_price_cents: number | null;
  status: string;
}

export interface ProductAttribute {
  attribute_id: string;
  name: string;
  input_type: string;
  value: string;
}

export interface MerchantProductDetail {
  id: string;
  shop_id: string;
  category: ProductCategoryRef;
  brand: ProductBrandRef | null;
  name: string;
  subtitle: string;
  description: string;
  status: ProductStatus;
  archived: boolean;
  forced_off_shelf: boolean;
  forced_off_shelf_reason: string;
  forced_off_shelf_at: string;
  forced_off_shelf_by: string;
  images: ProductImage[];
  skus: ProductSku[];
  attributes: ProductAttribute[];
  created_at: string;
  updated_at: string;
}

export interface MerchantBrandOption {
  id: string;
  name: string;
  logo_url: string;
  sort_order: number;
}

export interface MerchantProductUpdateInput {
  name?: string;
  subtitle?: string;
  description?: string;
  brand_id?: string;
}

export interface MerchantProductImageInput {
  image_key: string;
  sort_order: number;
  is_cover: boolean;
}

export interface CategoryAttributeOption {
  id: string;
  value: string;
  sort_order: number;
}

export interface CategoryAttribute {
  id: string;
  name: string;
  input_type: "text" | "number" | "select";
  is_required: boolean;
  sort_order: number;
  options: CategoryAttributeOption[];
}

export interface MerchantProductAttributeInput {
  attribute_id: string;
  option_id?: string;
  value_text?: string;
}

export interface SpecValueOption {
  id: string;
  value: string;
  sort_order: number;
}

export interface SpecGroupOption {
  id: string;
  name: string;
  sort_order: number;
  values: SpecValueOption[];
}

export interface MerchantSkuUpdateInput {
  sku_code?: string;
  status?: string;
}

export interface MerchantSkuPriceInput {
  price_cents?: number;
  original_price_cents?: number;
}

export interface MerchantSkuCreateInput {
  sku_code?: string;
  spec_value_ids: string[];
  price_cents: number;
  original_price_cents?: number;
}

export interface MerchantProductCreateInput {
  category_id: string;
  brand_id?: string;
  name: string;
  subtitle?: string;
  description?: string;
  images: MerchantProductImageInput[];
  skus: MerchantSkuCreateInput[];
  attributes: MerchantProductAttributeInput[];
}

export type StaffStatus = "pending" | "active" | "disabled";

export type StaffStatusFilter = StaffStatus | "";

export interface MerchantStaff {
  id: string;
  username: string;
  email: string;
  role_id: string;
  role_code: string;
  role_name: string;
  status: StaffStatus;
  must_change_password: boolean;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export interface MerchantStaffList {
  items: MerchantStaff[];
  meta: Meta;
}

export interface CreateMerchantStaffInput {
  username: string;
  email: string;
  password: string;
  role_id: string;
}

export interface MerchantRole {
  id: string;
  code: string;
  name: string;
  is_protected: boolean;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface MerchantPermission {
  code: string;
  label: string;
  group_name: string;
  sort_order: number;
  assignable: boolean;
}

export interface CreateMerchantRoleInput {
  name: string;
  permissions: string[];
}

export interface UpdateMerchantRoleInput {
  name?: string;
  permissions?: string[];
}

export interface MerchantAuditLog {
  id: string;
  scope: string;
  shop_id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string;
  target_name: string;
  detail: Record<string, unknown>;
  ip: string;
  user_agent: string;
  created_at: string;
}

export interface MerchantAuditLogList {
  items: MerchantAuditLog[];
  meta: Meta;
}

export interface ListMerchantAuditLogsQuery {
  action?: string;
  actor_id?: string;
  target_type?: string;
  target_id?: string;
  keyword?: string;
  from?: string;
  to?: string;
  page?: number;
  page_size?: number;
}

export interface MerchantCatalogAuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string;
  target_name: string;
  detail: Record<string, unknown>;
  ip: string;
  user_agent: string;
  created_at: string;
}

export interface MerchantCatalogAuditLogList {
  items: MerchantCatalogAuditLog[];
  meta: Meta;
}

export type MerchantAuditTab = "identity" | "catalog";

export interface MerchantAuditActionMeta {
  code: string;
  label: string;
  scope: "identity" | "catalog";
  target_types: string[];
}

export interface MerchantAuditTargetTypeMeta {
  code: string;
  label: string;
}

export interface MerchantAuditMeta {
  actions: MerchantAuditActionMeta[];
  target_types: MerchantAuditTargetTypeMeta[];
}

export interface CategoryNode {
  id: string;
  name: string;
  sort_order: number;
  is_leaf: boolean;
  children: CategoryNode[];
}
