import { Text, View } from "nsh";
import { Button, DataTable, type DataTableColumn } from "nsh/base";

import type { MerchantProduct } from "../../api/types";
import { formatDateTime, formatPriceRange } from "../../utils/format";
import { EntityAvatar } from "../EntityAvatar";
import { StatusPill } from "../StatusPill";
import { ProductStatusBadge } from "./ProductStatusBadge";

const COLUMNS: DataTableColumn[] = [
  { key: "name", title: "商品", width: 340, grow: 1 },
  { key: "status", title: "状态", width: 140 },
  { key: "price", title: "价格", width: 180 },
  { key: "sku_count", title: "SKU", width: 70 },
  { key: "updated_at", title: "更新时间", width: 170 },
  { key: "actions", title: "操作", width: 80 },
];

export function ProductTable(props: {
  rows: MerchantProduct[];
  onOpen: (product: MerchantProduct) => void;
}) {
  function openRow(row: number) {
    const product = props.rows[row];
    if (product !== undefined) {
      props.onOpen(product);
    }
  }

  return (
    <View class="min-h-0 flex-1">
      <DataTable
        class="flex-1"
        data={props.rows}
        columns={COLUMNS}
        rowHeight={56}
        headerHeight={40}
        fontSize={13}
        selection={null}
        rowSelectable={false}
        columnSelectable={false}
        cellSelectable={false}
        resizableColumns={false}
        movableColumns={false}
        stripe={false}
        accessibilityLabel="商品列表"
        classes={{
          root: "rounded-xl border border-border bg-card",
          header: "bg-muted/20",
          headerCell: "px-4",
          row: "cursor-pointer border-b border-border",
          rowHover: "bg-muted/40",
          cell: "px-4",
          empty: "min-h-[320px]",
        }}
        onRowPress={(event) => openRow(event.row)}
        onRowActivate={(event) => openRow(event.row)}
        renderHeaderCell={(cell) => (
          <Text class="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {cell.title}
          </Text>
        )}
        renderCell={(cell) => {
          const product = props.rows[cell.row];

          if (cell.key === "name") {
            return (
              <View class="flex-row items-center gap-3">
                <EntityAvatar
                  name={product.name}
                  url={product.cover_image_url}
                  class="h-10 w-10"
                  fallbackClass="text-sm"
                />
                <View class="min-w-0 flex-1 gap-0.5">
                  <Text class="truncate text-sm text-foreground">
                    {product.name}
                  </Text>
                  <Text class="truncate text-[10px] text-muted-foreground">
                    {product.subtitle || "—"}
                  </Text>
                </View>
              </View>
            );
          }

          if (cell.key === "status") {
            return (
              <View class="flex-row flex-wrap items-center gap-1.5">
                <ProductStatusBadge status={product.status} />
                {product.archived ? (
                  <StatusPill tone="neutral" label="已归档" />
                ) : null}
              </View>
            );
          }

          if (cell.key === "price") {
            return (
              <Text class="text-sm text-foreground">
                {formatPriceRange(
                  product.min_price_cents,
                  product.max_price_cents,
                  product.sku_count,
                )}
              </Text>
            );
          }

          if (cell.key === "sku_count") {
            return (
              <Text class="text-sm text-muted-foreground">
                {product.sku_count}
              </Text>
            );
          }

          if (cell.key === "updated_at") {
            return (
              <Text class="text-xs text-muted-foreground">
                {formatDateTime(product.updated_at)}
              </Text>
            );
          }

          if (cell.key === "actions") {
            return (
              <Button
                testID={`product-view-${product.id}`}
                onPress={() => props.onOpen(product)}
                class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
              >
                <Text class="text-[10px] text-muted-foreground">查看</Text>
              </Button>
            );
          }

          return (
            <Text class="text-sm text-muted-foreground">
              {cell.text || "—"}
            </Text>
          );
        }}
      />
    </View>
  );
}
