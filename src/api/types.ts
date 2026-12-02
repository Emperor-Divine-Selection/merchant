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
  shop_id: string;
  shop_name: string;
  permissions: string[];
}
