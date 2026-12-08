import { computed, effect, resource, signal, Text, View } from "nsh";

import { ApiError } from "../api/client";
import {
  getMerchantAuditMeta,
  listMerchantAuditLogs,
  listMerchantCatalogAuditLogs,
} from "../api/merchant-audit";
import type {
  ListMerchantAuditLogsQuery,
  MerchantAuditTab,
  Meta,
} from "../api/types";
import { AuditDetailDialog } from "../components/audit/AuditDetailDialog";
import { AuditFilters } from "../components/audit/AuditFilters";
import { AuditTable } from "../components/audit/AuditTable";
import { FilterTabs } from "../components/list/FilterTabs";
import { ListEmpty } from "../components/list/ListEmpty";
import { ListError } from "../components/list/ListError";
import { TableSkeleton } from "../components/list/TableSkeleton";
import { TablePagination } from "../components/TablePagination";
import { auth } from "../stores/auth";
import {
  toMerchantAuditRow,
  type MerchantAuditRow,
} from "../utils/audit";
import { apiErrorMessage } from "../utils/api-error";

const PAGE_SIZE = 20;

const TABS: { value: MerchantAuditTab; label: string }[] = [
  { value: "identity", label: "身份审计" },
  { value: "catalog", label: "商品审计" },
];

const SKELETON_COLUMNS = [
  { label: "时间", widthClass: "w-[140px]" },
  { label: "动作", widthClass: "w-[160px]", lines: 2 as const },
  { label: "操作者", widthClass: "w-[100px]" },
  { label: "目标", widthClass: "w-[140px]", lines: 2 as const },
  { label: "IP", widthClass: "w-[100px]" },
  { label: "详情", widthClass: "w-[60px]" },
];

type AuditPage = { items: MerchantAuditRow[]; meta: Meta };

export function AuditLogs() {
  const tab = signal<MerchantAuditTab>("identity");
  const filters = signal<ListMerchantAuditLogsQuery>({});
  const page = signal(1);
  const pageSize = signal(PAGE_SIZE);
  const selected = signal<MerchantAuditRow | null>(null);

  const logs = resource(
    () => ({
      tab: tab(),
      filters: filters(),
      page: page(),
      pageSize: pageSize(),
    }),
    async ({ tab, filters, page, pageSize }): Promise<AuditPage> => {
      const query: ListMerchantAuditLogsQuery = {
        ...filters,
        page,
        page_size: pageSize,
      };

      if (tab === "catalog") {
        const result = await listMerchantCatalogAuditLogs(query);
        return {
          items: result.items.map(toMerchantAuditRow),
          meta: result.meta,
        };
      }

      const result = await listMerchantAuditLogs(query);
      return {
        items: result.items.map(toMerchantAuditRow),
        meta: result.meta,
      };
    },
  );

  const items = computed(() => logs()?.items ?? []);
  const total = computed(() => logs()?.meta.total ?? 0);
  const pageCount = computed(() =>
    Math.max(1, Math.ceil(total() / pageSize())),
  );

  const meta = resource(() => getMerchantAuditMeta());

  const initialLoading = computed(
    () => logs.loading() && logs() === undefined,
  );
  const refreshing = computed(
    () => logs.loading() && logs() !== undefined,
  );

  effect(() => {
    const failure = logs.error() ?? meta.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

  function actionsFor(scope: MerchantAuditTab) {
    return (meta()?.actions ?? [])
      .filter((action) => action.scope === scope)
      .sort((left, right) =>
        left.label.localeCompare(right.label, "zh-CN"),
      );
  }

  function targetTypesFor(scope: MerchantAuditTab) {
    const codes = new Set(
      actionsFor(scope).flatMap((action) => action.target_types),
    );
    return (meta()?.target_types ?? []).filter((target) =>
      codes.has(target.code),
    );
  }

  function actionLabel(code: string): string {
    return (
      meta()?.actions.find((action) => action.code === code)?.label ?? code
    );
  }

  function targetLabel(code: string): string {
    return (
      meta()?.target_types.find((target) => target.code === code)?.label ??
      code
    );
  }

  function switchTab(next: MerchantAuditTab) {
    if (tab() === next) {
      return;
    }
    tab.set(next);
    filters.set({});
    page.set(1);
    selected.set(null);
  }

  function search(query: ListMerchantAuditLogsQuery) {
    filters.set(query);
    page.set(1);
  }

  function refresh() {
    logs.refetch();
  }

  function goToPage(next: number) {
    const target = Math.min(Math.max(1, next), pageCount());
    if (target !== page()) {
      page.set(target);
    }
  }

  function changePageSize(next: number) {
    if (next === pageSize()) {
      return;
    }
    pageSize.set(next);
    page.set(1);
  }

  if (!auth.hasPermission("audit.view")) {
    return (
      <View class="w-full flex-1 bg-background p-6">
        <ListError
          message="没有查看审计日志的权限"
          onRetry={() => auth.refresh()}
        />
      </View>
    );
  }

  return (
    <View class="w-full flex-1 gap-4 bg-background p-6">
      <View class="flex-row items-end justify-between">
        <View class="gap-1">
          <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            店铺 / 审计
          </Text>
          <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
            审计日志
          </Text>
          <Text class="text-xs text-muted-foreground">
            {() =>
              initialLoading() ? "正在读取审计日志…" : `共 ${total()} 条记录`}
          </Text>
        </View>
      </View>

      <FilterTabs
        tabs={() => TABS}
        value={tab}
        onChange={switchTab}
        testIDPrefix="audit-tab"
        accessibilityLabel="审计范围"
      />

      <AuditFilters
        scope={() => tab()}
        actions={() => actionsFor(tab())}
        targetTypes={() => targetTypesFor(tab())}
        onSearch={search}
      />

      {() => {
        if (initialLoading()) {
          return <TableSkeleton columns={SKELETON_COLUMNS} />;
        }

        const failure = logs.error();
        if (failure) {
          return (
            <ListError
              message={apiErrorMessage(failure, "审计日志加载失败", {
                1003: "筛选条件不合法，请检查日期或关键词",
                1005: "没有查看审计日志的权限",
              })}
              onRetry={refresh}
            />
          );
        }

        if (items().length === 0) {
          return (
            <ListEmpty
              title={
                tab() === "identity"
                  ? "暂无身份审计记录"
                  : "暂无商品审计记录"
              }
              description={
                tab() === "identity"
                  ? "员工、角色组等写操作会记录在这里"
                  : "商品、SKU 的写操作会记录在这里"
              }
            />
          );
        }

        return (
          <View class="min-h-0 flex-1 gap-3">
            <AuditTable
              rows={items()}
              actionLabel={actionLabel}
              targetLabel={targetLabel}
              onOpen={selected.set}
            />
            <TablePagination
              page={page}
              pageCount={pageCount}
              total={total}
              pageSize={pageSize}
              loading={refreshing}
              paginationLabel="审计日志分页"
              pageSizeTestID="audit-page-size"
              onPageChange={goToPage}
              onPageSizeChange={changePageSize}
            />
          </View>
        );
      }}

      {() => {
        const log = selected();
        if (log === null) {
          return null;
        }
        return (
          <AuditDetailDialog
            log={log}
            actionLabel={actionLabel}
            targetLabel={targetLabel}
            onClose={() => selected.set(null)}
          />
        );
      }}
    </View>
  );
}
