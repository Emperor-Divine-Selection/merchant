const ACTION_LABELS: Record<string, string> = {
  "merchant.staff.created": "创建员工",
  "merchant.staff.role_changed": "更换角色组",
  "merchant.staff.enabled": "启用员工",
  "merchant.staff.disabled": "停用员工",
  "merchant.staff.password_reset": "重置员工密码",
  "merchant.role.created": "创建角色组",
  "merchant.role.updated": "更新角色组",
  "merchant.role.deleted": "删除角色组",
};

const TARGET_LABELS: Record<string, string> = {
  merchant_staff: "员工",
  merchant_role: "角色组",
  merchant: "商户",
  shop: "店铺",
};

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

export function auditActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function auditActionOptions(): { value: string; title: string }[] {
  return Object.entries(ACTION_LABELS).map(([value, title]) => ({
    value,
    title,
  }));
}

export function auditTargetOptions(): { value: string; title: string }[] {
  return Object.entries(TARGET_LABELS).map(([value, title]) => ({
    value,
    title,
  }));
}

export function auditTargetLabel(targetType: string): string {
  return TARGET_LABELS[targetType] ?? targetType;
}

/** 列表里只显示短 ID；完整 ID 放详情。 */
export function shortId(id: string): string {
  if (id === "") {
    return "—";
  }
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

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
