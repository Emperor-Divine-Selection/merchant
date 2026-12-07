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
