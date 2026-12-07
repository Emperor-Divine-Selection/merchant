import type { StaffStatusFilter } from "../../api/types";
import type { FilterTab } from "../list/FilterTabs";
import type { SkeletonColumn } from "../list/TableSkeleton";

export const STAFF_PAGE_SIZE = 20;

export const STAFF_STATUS_TABS: FilterTab<StaffStatusFilter>[] = [
  { value: "", label: "全部" },
  { value: "active", label: "正常" },
  { value: "pending", label: "待激活" },
  { value: "disabled", label: "已停用" },
];

export const STAFF_SKELETON_COLUMNS: SkeletonColumn[] = [
  { label: "员工", widthClass: "min-w-0 flex-1", lines: 2 },
  { label: "角色组", widthClass: "w-[140px]", lines: 2 },
  { label: "状态", widthClass: "w-[120px]", kind: "badge" },
  { label: "创建时间", widthClass: "w-[140px]" },
];
