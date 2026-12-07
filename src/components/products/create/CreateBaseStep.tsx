import { Text, View } from "nsh";
import { Input, Select } from "nsh/base";

import type { MerchantBrandOption } from "../../../api/types";
import type { CategoryLeaf } from "../../../utils/category";
import { FormField } from "../../forms/FormBits";

export function CreateBaseStep(props: {
  categories: () => CategoryLeaf[];
  categoryId: () => string;
  onCategoryChange: (value: string) => void;
  brands: () => MerchantBrandOption[];
  brandId: () => string;
  onBrandChange: (value: string) => void;
  name: () => string;
  onNameChange: (value: string) => void;
  subtitle: () => string;
  onSubtitleChange: (value: string) => void;
  description: () => string;
  onDescriptionChange: (value: string) => void;
}) {
  const categoryLabel = () =>
    props.categories().find((item) => item.id === props.categoryId())?.label ??
    "请选择类目";

  const brandLabel = () => {
    const id = props.brandId();
    if (!id) {
      return "不选品牌";
    }
    return (
      props.brands().find((brand) => brand.id === id)?.name ?? "不选品牌"
    );
  };

  return (
    <View class="gap-4">
      <View class="gap-0.5">
        <Text class="text-sm font-medium text-foreground">基础信息</Text>
        <Text class="text-[11px] text-muted-foreground">
          类目确定后不能修改；品牌和描述可以稍后编辑
        </Text>
      </View>

      <View class="max-w-[720px] gap-4">
        <FormField label="类目" hint="必填，只能选叶子类目">
          {() => (
            <Select
              testID="create-category"
              value={props.categoryId()}
              items={props.categories().map((category) => ({
                value: category.id,
                title: category.label,
              }))}
              onChange={({ value }) => props.onCategoryChange(value ?? "")}
              popupClass="w-[360px] rounded-lg border border-border bg-popover p-1 shadow-lg"
              listClass="gap-0.5"
              itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
              trigger={
                <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                  <Text class="text-sm text-foreground">
                    {categoryLabel()}
                  </Text>
                  <Text class="text-[10px] text-muted-foreground">▾</Text>
                </View>
              }
            />
          )}
        </FormField>

        <FormField label="品牌" hint="可选，只显示启用中的品牌">
          {() => (
            <Select
              testID="create-brand"
              value={props.brandId()}
              items={[
                { value: "", title: "不选品牌" },
                ...props.brands().map((brand) => ({
                  value: brand.id,
                  title: brand.name,
                })),
              ]}
              onChange={({ value }) => props.onBrandChange(value ?? "")}
              popupClass="w-[320px] rounded-lg border border-border bg-popover p-1 shadow-lg"
              listClass="gap-0.5"
              itemClass="rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted selected:bg-muted selected:text-foreground"
              trigger={
                <View class="flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                  <Text class="text-sm text-foreground">{brandLabel()}</Text>
                  <Text class="text-[10px] text-muted-foreground">▾</Text>
                </View>
              }
            />
          )}
        </FormField>

        <FormField label="商品名" hint="必填，最多 255 个字符">
          <Input
            testID="create-name"
            value={props.name()}
            onChange={({ value }) => props.onNameChange(value)}
            maxLength={255}
            placeholder="输入商品名"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="副标题" hint="可选，最多 255 个字符">
          <Input
            testID="create-subtitle"
            value={props.subtitle()}
            onChange={({ value }) => props.onSubtitleChange(value)}
            maxLength={255}
            placeholder="一句话卖点"
            class="rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>

        <FormField label="描述" hint="可选">
          <Input
            testID="create-description"
            multiline
            value={props.description()}
            onChange={({ value }) => props.onDescriptionChange(value)}
            placeholder="介绍商品材质、功能、适用场景"
            class="min-h-[140px] rounded-lg border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:border-primary"
          />
        </FormField>
      </View>
    </View>
  );
}
