import { Text, View } from "nsh";
import { Button, Input, Select } from "nsh/base";

import type { MerchantBrandOption } from "../../api/types";
import { FormField } from "../forms/FormBits";

export function ProductEditForm(props: {
  name: () => string;
  subtitle: () => string;
  description: () => string;
  brandId: () => string;
  brands: () => MerchantBrandOption[];
  canEdit: boolean;
  dirty: () => boolean;
  saving: () => boolean;
  error: () => string | null;
  onNameChange: (value: string) => void;
  onSubtitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onBrandChange: (value: string) => void;
  onSave: () => void;
}) {
  function brandItems() {
    return [
      { value: "", title: "不选品牌" },
      ...props.brands().map((brand) => ({
        value: brand.id,
        title: brand.name,
      })),
    ];
  }

  function brandLabel(): string {
    const id = props.brandId();
    if (!id) {
      return "不选品牌";
    }
    return (
      props.brands().find((brand) => brand.id === id)?.name ?? "不选品牌"
    );
  }

  return (
    <View class="gap-4 rounded-xl border border-border bg-card p-5">
      <View class="gap-0.5">
        <Text class="text-sm font-medium text-foreground">基础信息</Text>
        <Text class="text-[11px] text-muted-foreground">
          类目由创建时确定；店名、类目暂不支持修改
        </Text>
      </View>

      <View class="max-w-[720px] gap-4">
        <FormField label="商品名" hint="最多 255 个字符">
          <Input
            testID="product-edit-name"
            value={props.name()}
            onChange={({ value }) => props.onNameChange(value)}
            readonly={!props.canEdit}
            maxLength={255}
            placeholder="输入商品名"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="副标题" hint="可选，最多 255 个字符">
          <Input
            testID="product-edit-subtitle"
            value={props.subtitle()}
            onChange={({ value }) => props.onSubtitleChange(value)}
            readonly={!props.canEdit}
            maxLength={255}
            placeholder="一句话卖点"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="品牌" hint="可选，只显示启用中的品牌">
          {() => (
            <Select
              testID="product-edit-brand"
              value={props.brandId()}
              items={brandItems()}
              onChange={({ value }) =>
                props.onBrandChange(value ?? "")
              }
              popupClass="w-[320px] rounded-lg border border-border bg-popover p-1 shadow-lg"
              listClass="gap-0.5"
              itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground disabled:opacity-40"
              trigger={
                <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                  <Text class="text-sm text-foreground">{brandLabel()}</Text>
                  <Text class="text-[10px] text-muted-foreground">▾</Text>
                </View>
              }
            />
          )}
        </FormField>

        <FormField label="描述" hint="可选">
          <Input
            testID="product-edit-description"
            multiline
            value={props.description()}
            onChange={({ value }) => props.onDescriptionChange(value)}
            readonly={!props.canEdit}
            placeholder="介绍商品材质、功能、适用场景"
            class="min-h-[140px] rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        {() =>
          props.error() === null ? null : (
            <Text class="text-xs text-destructive">{props.error()}</Text>
          )
        }
      </View>

      <View class="flex-row items-center justify-between border-t border-border pt-4">
        <Text class="text-[11px] text-muted-foreground">
          保存后会立即更新商品资料
        </Text>
        {() =>
          props.canEdit ? (
            <Button
              testID="product-edit-save"
              onPress={props.onSave}
              disabled={!props.dirty() || props.saving()}
              busy={props.saving()}
              class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
            >
              <Text class="text-xs font-semibold text-primary-foreground">
                {props.saving() ? "保存中…" : "保存基础信息"}
              </Text>
            </Button>
          ) : (
            <Text class="text-[11px] text-muted-foreground">
              没有修改权限
            </Text>
          )
        }
      </View>
    </View>
  );
}
