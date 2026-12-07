import type { StaffStatus } from "../api/types";
import type { StatusTone } from "../components/StatusPill";

export function staffStatusMeta(status: StaffStatus): {
  tone: StatusTone;
  label: string;
} {
  if (status === "active") {
    return { tone: "success", label: "正常" };
  }
  if (status === "pending") {
    return { tone: "warning", label: "待激活" };
  }
  return { tone: "danger", label: "已停用" };
}
