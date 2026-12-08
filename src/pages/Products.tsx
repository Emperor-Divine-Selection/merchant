import { computed, effect, resource, signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";

import { ApiError } from "../api/client";
import { listMerchantProducts } from "../api/merchant-products";
import type { ProductStatusFilter } from "../api/types";
import { FilterTabs } from "../components/list/FilterTabs";
import { ListEmpty } from "../components/list/ListEmpty";
import { ListError } from "../components/list/ListError";
import { TableSkeleton } from "../components/list/TableSkeleton";
import {
  PRODUCT_PAGE_SIZE,
  PRODUCT_SKELETON_COLUMNS,
  PRODUCT_STATUS_TABS,
} from "../components/products/productListMeta";
import { ProductTable } from "../components/products/ProductTable";
import { TablePagination } from "../components/TablePagination";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";

export function Products(props: {
  onOpen: (productId: string) => void;
  onCreate: () => void;
}) {
  const status = signal<ProductStatusFilter>("");
  const archived = signal(false);
  const keywordDraft = signal("");
  const keyword = signal("");
  const page = signal(1);
  const pageSize = signal(PRODUCT_PAGE_SIZE);

  const products = resource(
    () => ({
      status: status(),
      archived: archived(),
      keyword: keyword(),
      page: page(),
      pageSize: pageSize(),
    }),
    (query) =>
      listMerchantProducts({
        status: query.status,
        archived: query.archived,
        keyword: query.keyword,
        page: query.page,
        page_size: query.pageSize,
      }),
  );

  const items = computed(() => products()?.items ?? []);
  const total = computed(() => products()?.meta.total ?? 0);
  const pageCount = computed(() =>
    Math.max(1, Math.ceil(total() / pageSize())),
  );
  const initialLoading = computed(
    () => products.loading() && products() === undefined,
  );
  const refreshing = computed(
    () => products.loading() && products() !== undefined,
  );

  effect(() => {
    const failure = products.error();
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }
  });

  function selectStatus(value: ProductStatusFilter) {
    if (status() === value) {
      return;
    }
    status.set(value);
    page.set(1);
  }

  function toggleArchived() {
    archived.update((value) => !value);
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
    products.refetch();
  }

  function emptyTitle(): string {
    if (keyword() !== "") {
      return "没有匹配的商品";
    }
    if (archived()) {
      return "没有已归档商品";
    }
    return "还没有商品";
  }

  function emptyDescription(): string {
    if (keyword() !== "") {
      return "换一个关键词，或清空搜索条件后再试";
    }
    if (archived()) {
      return "归档后的商品会出现在这里";
    }
    return "创建第一个商品后，它会显示在这里";
  }

  return (
    <View class="w-full flex-1 gap-4 bg-background p-6">
      <View class="flex-row items-end justify-between">
        <View class="gap-1">
          <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            店铺 / 商品
          </Text>
          <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
            商品列表
          </Text>
          <Text class="text-xs text-muted-foreground">
            {() =>
              initialLoading()
                ? "正在读取商品…"
                : `共 ${total()} 个商品`}
          </Text>
        </View>

        <View class="flex-row items-center gap-2">
          {() =>
            auth.hasPermission("product.create") &&
            auth.hasPermission("product.price.edit") ? (
              <Button
                testID="product-create"
                onPress={props.onCreate}
                class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
              >
                <Text class="text-xs font-semibold text-primary-foreground">
                  新建商品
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
            testID="product-archived"
            onPress={toggleArchived}
            class={
              archived()
                ? "rounded-md border border-primary/40 bg-primary/10 px-3 py-2 hover:bg-primary/15 active:bg-primary/20"
                : "rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
            }
          >
            <Text
              class={
                archived()
                  ? "text-xs text-primary"
                  : "text-xs text-muted-foreground"
              }
            >
              只看归档
            </Text>
          </Button>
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
          tabs={() => PRODUCT_STATUS_TABS}
          value={() => status()}
          onChange={selectStatus}
          testIDPrefix="product-tab"
          accessibilityLabel="商品状态筛选"
        />

        <View class="flex-row items-center gap-2">
          <Input
            testID="product-keyword"
            value={keywordDraft()}
            onChange={({ value }) => keywordDraft.set(value)}
            onSubmit={applySearch}
            placeholder="搜索商品名 / 副标题 / SKU 编码"
            returnKeyType="search"
            class="w-[280px] rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
          <Button
            testID="product-search"
            onPress={applySearch}
            class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
          >
            <Text class="text-xs text-muted-foreground">搜索</Text>
          </Button>
        </View>
      </View>

      {() => {
        if (initialLoading()) {
          return <TableSkeleton columns={PRODUCT_SKELETON_COLUMNS} />;
        }

        const failure = products.error();
        if (failure) {
          return (
            <ListError
              message={apiErrorMessage(failure, "商品列表加载失败", {
                1005: "没有权限查看商品",
              })}
              onRetry={refresh}
            />
          );
        }

        const rows = items();
        if (rows.length === 0) {
          return (
            <ListEmpty
              title={emptyTitle()}
              description={emptyDescription()}
            >
              {() =>
                keyword() === "" &&
                !archived() &&
                auth.hasPermission("product.create") &&
                auth.hasPermission("product.price.edit") ? (
                  <Button
                    testID="product-empty-create"
                    onPress={props.onCreate}
                    class="rounded-md bg-primary px-3 py-2 hover:bg-primary/90 active:bg-primary/90"
                  >
                    <Text class="text-xs font-semibold text-primary-foreground">
                      新建商品
                    </Text>
                  </Button>
                ) : null
              }
            </ListEmpty>
          );
        }

        return (
          <View class="min-h-0 flex-1 gap-3">
            <ProductTable
              rows={rows}
              onOpen={(product) => props.onOpen(product.id)}
            />
            <TablePagination
              page={page}
              pageCount={pageCount}
              total={total}
              pageSize={pageSize}
              loading={refreshing}
              unit="个商品"
              paginationLabel="商品分页"
              pageSizeTestID="product-page-size"
              onPageChange={goToPage}
              onPageSizeChange={changePageSize}
            />
          </View>
        );
      }}
    </View>
  );
}
