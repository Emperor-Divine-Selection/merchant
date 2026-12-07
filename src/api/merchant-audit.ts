import { API_PREFIX, request } from "./client";
import type {
  ListMerchantAuditLogsQuery,
  MerchantAuditLog,
  MerchantAuditLogList,
} from "./types";

function buildQuery(query: ListMerchantAuditLogsQuery): string {
  const params: string[] = [];

  for (const key of [
    "action",
    "actor_id",
    "target_type",
    "target_id",
    "from",
    "to",
  ] as const) {
    const value = query[key];
    if (value && value.trim() !== "") {
      params.push(`${key}=${encodeURIComponent(value.trim())}`);
    }
  }

  if (query.page !== undefined) {
    params.push(`page=${query.page}`);
  }
  if (query.page_size !== undefined) {
    params.push(`page_size=${query.page_size}`);
  }

  return params.length === 0 ? "" : `?${params.join("&")}`;
}

/** 本店身份 / 权限 / 员工 / 角色组审计；支持过滤和分页。 */
export async function listMerchantAuditLogs(
  query: ListMerchantAuditLogsQuery = {},
): Promise<MerchantAuditLogList> {
  const envelope = await request<MerchantAuditLog[]>(
    `${API_PREFIX}/merchant/audit-logs${buildQuery(query)}`,
  );

  return {
    items: envelope.data ?? [],
    meta: envelope.meta,
  };
}
