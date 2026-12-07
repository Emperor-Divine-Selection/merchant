import { ApiError, API_PREFIX, request } from "./client";
import type {
  CreateMerchantRoleInput,
  MerchantPermission,
  MerchantRole,
  UpdateMerchantRoleInput,
} from "./types";

/** 本店角色组：内置 owner + 自建组。 */
export async function listMerchantRoles(): Promise<MerchantRole[]> {
  const envelope = await request<MerchantRole[]>(
    `${API_PREFIX}/merchant/roles`,
  );

  return envelope.data ?? [];
}

/** 商户端权限目录；只有 assignable 的权限能勾给自建组。 */
export async function listMerchantPermissions(): Promise<MerchantPermission[]> {
  const envelope = await request<MerchantPermission[]>(
    `${API_PREFIX}/merchant/permissions`,
  );

  return envelope.data ?? [];
}

export async function createMerchantRole(
  input: CreateMerchantRoleInput,
): Promise<MerchantRole> {
  const envelope = await request<MerchantRole>(
    `${API_PREFIX}/merchant/roles`,
    {
      method: "POST",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "创建成功但没有返回角色组");
  }

  return envelope.data;
}

export async function updateMerchantRole(
  roleId: string,
  input: UpdateMerchantRoleInput,
): Promise<MerchantRole> {
  const envelope = await request<MerchantRole>(
    `${API_PREFIX}/merchant/roles/${roleId}`,
    {
      method: "PATCH",
      body: input,
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回角色组");
  }

  return envelope.data;
}

export async function deleteMerchantRole(roleId: string): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/roles/${roleId}`, {
    method: "DELETE",
  });
}
