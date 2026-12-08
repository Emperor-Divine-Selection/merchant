import { computed, effect, resource, signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../api/client";
import { listMerchantRoles } from "../api/merchant-roles";
import { listMerchantStaff } from "../api/merchant-staff";
import type {
  MerchantStaff,
  StaffStatusFilter,
} from "../api/types";
import { FilterTabs } from "../components/list/FilterTabs";
import { ListEmpty } from "../components/list/ListEmpty";
import { ListError } from "../components/list/ListError";
import { TableSkeleton } from "../components/list/TableSkeleton";
import { CreateStaffDialog } from "../components/staff/CreateStaffDialog";
import { StaffActionDialogs } from "../components/staff/StaffActionDialogs";
import { StaffDetailDialog } from "../components/staff/StaffDetailDialog";
import {
  STAFF_PAGE_SIZE,
  STAFF_SKELETON_COLUMNS,
  STAFF_STATUS_TABS,
} from "../components/staff/staffListMeta";
import { StaffTable } from "../components/staff/StaffTable";
import { TablePagination } from "../components/TablePagination";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";

export function Staff() {
  const status = signal<StaffStatusFilter>("");
  const keywordDraft = signal("");
  const keyword = signal("");
  const page = signal(1);
  const pageSize = signal(STAFF_PAGE_SIZE);
  const creating = signal(false);
  const selected = signal<MerchantStaff | null>(null);
  const roleTarget = signal<MerchantStaff | null>(null);
  const statusTarget = signal<MerchantStaff | null>(null);
  const passwordTarget = signal<MerchantStaff | null>(null);

  const staff = resource(
    () => ({
      status: status(),
      keyword: keyword(),
      page: page(),
      pageSize: pageSize(),
    }),
    (query) =>
      listMerchantStaff({
        status: query.status,
        keyword: query.keyword,
        page: query.page,
        page_size: query.pageSize,
      }),
  );

  const roles = resource(() =>
    auth.hasPermission("staff.role.manage")
      ? listMerchantRoles()
      : Promise.resolve([]),
  );

  const items = computed(() => staff()?.items ?? []);
  const total = computed(() => staff()?.meta.total ?? 0);
  const pageCount = computed(() =>
    Math.max(1, Math.ceil(total() / pageSize())),
  );
  const initialLoading = computed(
    () => staff.loading() && staff() === undefined,
  );
  const refreshing = computed(
    () => staff.loading() && staff() !== undefined,
  );

  const canCreate = () =>
    auth.hasPermission("staff.account.manage") &&
    auth.hasPermission("staff.role.manage");
  const canManage = () => auth.hasPermission("staff.account.manage");

  effect(() => {
    const failure = staff.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

  function selectStatus(value: StaffStatusFilter) {
    if (status() === value) {
      return;
    }
    status.set(value);
    page.set(1);
  }

  function applySearch() {
    keyword.set(keywordDraft().trim());
    page.set(1);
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

  function refresh() {
    staff.refetch();
  }

  if (!auth.hasPermission("staff.view")) {
    return (
      <View class="w-full flex-1 bg-background p-6">
        <ListError
          message="没有查看员工的权限"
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
            店铺 / 员工
          </Text>
          <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
            员工列表
          </Text>
          <Text class="text-xs text-muted-foreground">
            {() =>
              initialLoading() ? "正在读取员工…" : `共 ${total()} 名员工`}
          </Text>
        </View>

        <View class="flex-row items-center gap-2">
          {() =>
            canCreate() ? (
              <Button
                testID="staff-create"
                onPress={() => creating.set(true)}
                class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
              >
                <Text class="text-xs font-semibold text-primary-foreground">
                  新建员工
                </Text>
              </Button>
            ) : null
          }
          {() =>
            refreshing() ? (
              <Text class="text-[11px] text-muted-foreground">刷新中…</Text>
            ) : null
          }
          <Button
            onPress={refresh}
            class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
          >
            <Text class="text-xs text-muted-foreground">刷新</Text>
          </Button>
        </View>
      </View>

      <View class="flex-row flex-wrap items-center justify-between gap-3">
        <FilterTabs
          tabs={() => STAFF_STATUS_TABS}
          value={() => status()}
          onChange={selectStatus}
          testIDPrefix="staff-tab"
          accessibilityLabel="员工状态筛选"
        />

        <View class="flex-row items-center gap-2">
          <Input
            testID="staff-keyword"
            value={keywordDraft()}
            onChange={({ value }) => keywordDraft.set(value)}
            onSubmit={applySearch}
            placeholder="搜索用户名 / 邮箱"
            returnKeyType="search"
            class="w-[260px] rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
          <Button
            testID="staff-search"
            onPress={applySearch}
            class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
          >
            <Text class="text-xs text-muted-foreground">搜索</Text>
          </Button>
        </View>
      </View>

      {() => {
        if (initialLoading()) {
          return <TableSkeleton columns={STAFF_SKELETON_COLUMNS} />;
        }

        const failure = staff.error();
        if (failure) {
          return (
            <ListError
              message={apiErrorMessage(failure, "员工列表加载失败", {
                1005: "没有查看员工的权限",
              })}
              onRetry={refresh}
            />
          );
        }

        const rows = items();
        if (rows.length === 0) {
          return (
            <ListEmpty
              title={keyword() === "" ? "还没有员工" : "没有匹配的员工"}
              description={
                keyword() === ""
                  ? "创建员工账号后，他们会显示在这里"
                  : "换一个关键词，或清空搜索条件后再试"
              }
            >
              {() =>
                keyword() === "" && canCreate() ? (
                  <Button
                    testID="staff-empty-create"
                    onPress={() => creating.set(true)}
                    class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
                  >
                    <Text class="text-xs font-semibold text-primary-foreground">
                      新建员工
                    </Text>
                  </Button>
                ) : null
              }
            </ListEmpty>
          );
        }

        return (
          <View class="min-h-0 flex-1 gap-3">
            <StaffTable
              rows={rows}
              onOpen={selected.set}
            />
            <TablePagination
              page={page}
              pageCount={pageCount}
              total={total}
              pageSize={pageSize}
              loading={refreshing}
              unit="名员工"
              paginationLabel="员工分页"
              pageSizeTestID="staff-page-size"
              onPageChange={goToPage}
              onPageSizeChange={changePageSize}
            />
          </View>
        );
      }}

      {() => {
        const target = selected();
        if (target === null) {
          return null;
        }

        return (
          <StaffDetailDialog
            staff={target}
            canManage={canManage()}
            onChangeRole={() => {
              selected.set(null);
              roleTarget.set(target);
            }}
            onToggleStatus={() => {
              selected.set(null);
              statusTarget.set(target);
            }}
            onResetPassword={() => {
              selected.set(null);
              passwordTarget.set(target);
            }}
            onClose={() => selected.set(null)}
          />
        );
      }}

      {() =>
        creating() ? (
          <CreateStaffDialog
            roles={() => roles() ?? []}
            onClose={() => creating.set(false)}
            onCreated={() => staff.refetch()}
          />
        ) : null
      }

      <StaffActionDialogs
        roleTarget={roleTarget}
        statusTarget={statusTarget}
        passwordTarget={passwordTarget}
        roles={() => roles() ?? []}
        onCloseRole={() => roleTarget.set(null)}
        onCloseStatus={() => statusTarget.set(null)}
        onClosePassword={() => passwordTarget.set(null)}
        onSaved={() => staff.refetch()}
      />
    </View>
  );
}
