import type { ProductStatusFilter } from "../../api/types";
import type { FilterTab } from "../list/FilterTabs";
import type { SkeletonColumn } from "../list/TableSkeleton";

export const PRODUCT_PAGE_SIZE = 20;

export const PRODUCT_STATUS_TABS: FilterTab<ProductStatusFilter>[] = [
  { value: "", label: "全部" },
  { value: "draft", label: "草稿" },
  { value: "on_sale", label: "在售" },
  { value: "off_shelf", label: "已下架" },
];

export const PRODUCT_SKELETON_COLUMNS: SkeletonColumn[] = [
  { label: "商品", widthClass: "min-w-0 flex-1", lines: 2 },
  { label: "状态", widthClass: "w-[100px]", kind: "badge" },
  { label: "价格", widthClass: "w-[120px]" },
  { label: "SKU", widthClass: "w-[60px]" },
  { label: "更新时间", widthClass: "w-[140px]" },
];
