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
