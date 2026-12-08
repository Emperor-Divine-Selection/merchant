import type {
  MerchantAuditLog,
  MerchantCatalogAuditLog,
} from "../api/types";

const DETAIL_LABELS: Record<string, string> = {
  username: "账号",
  email: "邮箱",
  nickname: "昵称",
  name: "名称",
  shop_name: "店铺名",
  status: "状态",
  reason: "原因",
  role_id: "角色组 ID",
  old_role_id: "原角色组 ID",
  new_role_id: "新角色组 ID",
  new_role_code: "新角色组代码",
  permissions: "权限",
  old_permissions: "原权限",
  new_permissions: "新权限",
  value: "值",
  old_value: "原值",
  new_value: "新值",
  sort_order: "排序",
  old_sort_order: "原排序",
  new_sort_order: "新排序",
  input_type: "输入类型",
  is_required: "必填",
};

export type AuditDetailEntry = {
  key: string;
  label: string;
  value: string;
};

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }
  if (typeof value === "string") {
    return value || "—";
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

export function auditDetailEntries(
  detail: Record<string, unknown>,
): AuditDetailEntry[] {
  return Object.entries(detail).map(([key, value]) => ({
    key,
    label: DETAIL_LABELS[key] ?? key,
    value: formatDetailValue(value),
  }));
}

export type MerchantAuditRow = {
  id: string;
  scope: string;
  shopId: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  targetName: string;
  detail: Record<string, unknown>;
  ip: string;
  userAgent: string;
  createdAt: string;
};

export function toMerchantAuditRow(
  log: MerchantAuditLog | MerchantCatalogAuditLog,
): MerchantAuditRow {
  return {
    id: log.id,
    scope: "scope" in log ? log.scope : "catalog",
    shopId: "shop_id" in log ? log.shop_id : "",
    actorId: log.actor_id,
    actorName: log.actor_name,
    action: log.action,
    targetType: log.target_type,
    targetId: log.target_id,
    targetName: log.target_name,
    detail: log.detail,
    ip: log.ip,
    userAgent: log.user_agent,
    createdAt: log.created_at,
  };
}

export function auditScopeLabel(scope: string): string {
  if (scope === "merchant") {
    return "商户";
  }
  if (scope === "catalog") {
    return "商品";
  }
  return scope || "—";
}
