import { computed, effect, resource, signal, Text, View } from "nsh";

import { ApiError } from "../api/client";
import { listMerchantAuditLogs } from "../api/merchant-audit";
import { listMerchantRoles } from "../api/merchant-roles";
import { listMerchantStaff } from "../api/merchant-staff";
import type {
  ListMerchantAuditLogsQuery,
  MerchantAuditLog,
} from "../api/types";
import { AuditDetailDialog } from "../components/audit/AuditDetailDialog";
import { AuditFilters } from "../components/audit/AuditFilters";
import { AuditTable } from "../components/audit/AuditTable";
import { ListEmpty } from "../components/list/ListEmpty";
import { ListError } from "../components/list/ListError";
import { TableSkeleton } from "../components/list/TableSkeleton";
import { TablePagination } from "../components/TablePagination";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";
import { auditTargetLabel } from "../utils/audit";

const PAGE_SIZE = 20;

const SKELETON_COLUMNS = [
  { label: "时间", widthClass: "w-[140px]" },
  { label: "动作", widthClass: "w-[160px]", lines: 2 as const },
  { label: "操作者", widthClass: "w-[100px]" },
  { label: "目标", widthClass: "w-[140px]", lines: 2 as const },
  { label: "IP", widthClass: "w-[100px]" },
  { label: "详情", widthClass: "w-[60px]" },
];

export function AuditLogs() {
  const filters = signal<ListMerchantAuditLogsQuery>({});
  const page = signal(1);
  const pageSize = signal(PAGE_SIZE);
  const selected = signal<MerchantAuditLog | null>(null);

  const logs = resource(
    () => ({
      ...filters(),
      page: page(),
      pageSize: pageSize(),
    }),
    (query) =>
      listMerchantAuditLogs({
        ...query,
        page: query.page,
        page_size: query.pageSize,
      }),
  );

  const items = computed(() => logs()?.items ?? []);
  const total = computed(() => logs()?.meta.total ?? 0);
  const pageCount = computed(() =>
    Math.max(1, Math.ceil(total() / pageSize())),
  );

  const staff = resource(() =>
    auth.hasPermission("staff.view")
      ? listMerchantStaff({ page: 1, page_size: 100 })
      : Promise.resolve({ items: [], meta: {} }),
  );
  const roles = resource(() =>
    auth.hasPermission("staff.role.manage")
      ? listMerchantRoles()
      : Promise.resolve([]),
  );

  const staffNames = computed(
    () => new Map((staff()?.items ?? []).map((item) => [item.id, item.username])),
  );
  const roleNames = computed(
    () => new Map((roles() ?? []).map((role) => [role.id, role.name])),
  );
  const initialLoading = computed(
    () => logs.loading() && logs() === undefined,
  );
  const refreshing = computed(
    () => logs.loading() && logs() !== undefined,
  );

  effect(() => {
    const failure = logs.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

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

  const selfId = auth.currentUser()?.id ?? "";

  const actorLabel = (actorId: string): string =>
    actorId === selfId ? "本人" : (staffNames().get(actorId) ?? "其他账号");

  const targetLabel = (log: MerchantAuditLog): string => {
    const staffTarget =
      log.target_type === "merchant_staff" ||
      (log.target_type === "merchant" && staffNames().has(log.target_id));
    const base = staffTarget
      ? "员工"
      : auditTargetLabel(log.target_type) || "—";
    const name = staffTarget
      ? staffNames().get(log.target_id)
      : log.target_type === "merchant_role"
        ? roleNames().get(log.target_id)
        : undefined;
    return name === undefined ? base : `${base} · ${name}`;
  };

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

      <AuditFilters onSearch={search} />

      {() => {
        if (initialLoading()) {
          return <TableSkeleton columns={SKELETON_COLUMNS} />;
        }

        const failure = logs.error();
        if (failure) {
          return (
            <ListError
              message={apiErrorMessage(failure, "审计日志加载失败", {
                1003: "过滤条件不合法，请检查 UUID 和时间格式",
                1005: "没有查看审计日志的权限",
              })}
              onRetry={refresh}
            />
          );
        }

        if (items().length === 0) {
          return (
            <ListEmpty
              title="没有审计记录"
              description="员工、角色组等写操作会记录在这里"
            />
          );
        }

        return (
          <View class="min-h-0 flex-1 gap-3">
            <AuditTable
              rows={items()}
              actorLabel={actorLabel}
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
            actorLabel={actorLabel(log.actor_id)}
            targetLabel={targetLabel(log)}
            onClose={() => selected.set(null)}
          />
        );
      }}
    </View>
  );
}
