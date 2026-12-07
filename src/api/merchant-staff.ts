import { ApiError, API_PREFIX, request } from "./client";
import type {
  CreateMerchantStaffInput,
  MerchantStaff,
  MerchantStaffList,
  StaffStatusFilter,
} from "./types";

function buildQuery(query: {
  status?: StaffStatusFilter;
  keyword?: string;
  page?: number;
  page_size?: number;
}): string {
  const params: string[] = [];

  if (query.status) {
    params.push(`status=${encodeURIComponent(query.status)}`);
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

export async function listMerchantStaff(query: {
  status?: StaffStatusFilter;
  keyword?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<MerchantStaffList> {
  const envelope = await request<MerchantStaff[]>(
    `${API_PREFIX}/merchant/staff${buildQuery(query)}`,
  );

  return {
    items: envelope.data ?? [],
    meta: envelope.meta,
  };
}

export async function createMerchantStaff(
  input: CreateMerchantStaffInput,
): Promise<MerchantStaff> {
  const envelope = await request<MerchantStaff>(
    `${API_PREFIX}/merchant/staff`,
    {
      method: "POST",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "创建成功但没有返回员工");
  }

  return envelope.data;
}

export async function updateMerchantStaffRole(
  staffId: string,
  roleId: string,
): Promise<MerchantStaff> {
  const envelope = await request<MerchantStaff>(
    `${API_PREFIX}/merchant/staff/${staffId}`,
    {
      method: "PATCH",
      body: { role_id: roleId },
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回员工");
  }

  return envelope.data;
}

export async function disableMerchantStaff(
  staffId: string,
): Promise<MerchantStaff> {
  const envelope = await request<MerchantStaff>(
    `${API_PREFIX}/merchant/staff/${staffId}/disable`,
    { method: "POST" },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "停用成功但没有返回员工");
  }

  return envelope.data;
}

export async function enableMerchantStaff(
  staffId: string,
): Promise<MerchantStaff> {
  const envelope = await request<MerchantStaff>(
    `${API_PREFIX}/merchant/staff/${staffId}/enable`,
    { method: "POST" },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "启用成功但没有返回员工");
  }

  return envelope.data;
}

export async function resetMerchantStaffPassword(
  staffId: string,
  password: string,
): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/staff/${staffId}/reset-password`, {
    method: "POST",
    body: { password },
  });
}
