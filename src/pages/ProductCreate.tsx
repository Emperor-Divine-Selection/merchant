import { resource, Scroll, signal, Text, View } from "nsh";

import { ApiError } from "../api/client";
import {
  listMerchantBrands,
  listMerchantCategories,
  listMerchantCategoryAttributes,
} from "../api/merchant-catalog";
import { ListError } from "../components/list/ListError";
import { CreateAttributesStep } from "../components/products/create/CreateAttributesStep";
import { CreateBaseStep } from "../components/products/create/CreateBaseStep";
import { createImagesState } from "../components/products/create/create-images";
import { CreateImagesStep } from "../components/products/create/CreateImagesStep";
import {
  CreateStepper,
  CreateWizardFooter,
} from "../components/products/create/CreateWizardChrome";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";
import { flattenLeafCategories } from "../utils/category";

const STEPS = [
  { key: "base", label: "基础信息" },
  { key: "images", label: "图集" },
  { key: "attributes", label: "参数" },
  { key: "sku", label: "SKU" },
];

export function ProductCreate(props: { onCreated: (productId: string) => void }) {
  const categories = resource(() => listMerchantCategories());
  const brands = resource(() => listMerchantBrands());

  const step = signal(0);
  const pageError = signal<string | null>(null);

  const categoryId = signal("");
  const brandId = signal("");
  const name = signal("");
  const subtitle = signal("");
  const description = signal("");
  const attributeValues = signal<Record<string, string>>({});

  const categoryAttributes = resource(
    () => categoryId(),
    (id) =>
      id === ""
        ? Promise.resolve([])
        : listMerchantCategoryAttributes(id),
  );

  const imageState = createImagesState();

  const canCreate = () =>
    auth.hasPermission("product.create") &&
    auth.hasPermission("product.price.edit");
  const canManageImages = () =>
    auth.hasPermission("product.images.manage");

  const categoryLeaves = () => flattenLeafCategories(categories() ?? []);

  function changeCategory(value: string) {
    if (categoryId() === value) {
      return;
    }
    categoryId.set(value);
    attributeValues.set({});
    pageError.set(null);
  }

  function setAttribute(attributeId: string, value: string) {
    attributeValues.update((map) => ({ ...map, [attributeId]: value }));
  }

  function next() {
    pageError.set(null);

    if (step() === 0) {
      if (categoryId() === "") {
        pageError.set("请选择类目");
        return;
      }
      if (name().trim() === "") {
        pageError.set("商品名不能为空");
        return;
      }
      if (Array.from(name().trim()).length > 255) {
        pageError.set("商品名不能超过 255 个字符");
        return;
      }
      if (Array.from(subtitle()).length > 255) {
        pageError.set("副标题不能超过 255 个字符");
        return;
      }
      step.set(1);
      return;
    }

    if (step() === 1) {
      if (imageState.images().length === 0) {
        pageError.set("至少上传一张商品图");
        return;
      }
      if (
        imageState.images().filter((image) => image.is_cover).length !== 1
      ) {
        pageError.set("必须恰好有一张封面");
        return;
      }
      step.set(2);
      return;
    }

    if (step() === 2) {
      const list = categoryAttributes();
      if (list === undefined) {
        pageError.set("参数还在加载，请稍候");
        return;
      }

      for (const attribute of list) {
        if (
          attribute.is_required &&
          (attributeValues()[attribute.id] ?? "").trim() === ""
        ) {
          pageError.set(`请填写参数：${attribute.name}`);
          return;
        }
      }

      step.set(3);
    }
  }

  if (!canCreate()) {
    return (
      <View class="w-full flex-1 bg-background p-6">
        <ListError
          message="没有创建商品的权限"
          onRetry={() => auth.refresh()}
        />
      </View>
    );
  }

  return (
    <View class="w-full flex-1 gap-5 bg-background p-6">
      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          商品
        </Text>
        <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
          新建商品
        </Text>
        <Text class="text-xs text-muted-foreground">
          按步骤填写，最后一次性创建草稿
        </Text>
      </View>

      <CreateStepper steps={STEPS} current={step()} />

      {() =>
        pageError() === null ? null : (
          <Text class="text-sm text-destructive">{pageError()}</Text>
        )
      }

      <Scroll class="flex-1">
        {() => {
          if (categories.loading() && categories() === undefined) {
            return (
              <View class="min-h-[360px] items-center justify-center">
                <Text class="text-sm text-muted-foreground">
                  正在读取类目…
                </Text>
              </View>
            );
          }

          if (categories.error()) {
            return (
              <ListError
                message={apiErrorMessage(categories.error(), "类目加载失败", {
                  1005: "没有查看类目的权限",
                })}
                onRetry={() => categories.refetch()}
              />
            );
          }

          if (step() === 0) {
            return (
              <CreateBaseStep
                categories={categoryLeaves}
                categoryId={categoryId}
                onCategoryChange={changeCategory}
                brands={() => brands() ?? []}
                brandId={brandId}
                onBrandChange={brandId.set}
                name={name}
                onNameChange={name.set}
                subtitle={subtitle}
                onSubtitleChange={subtitle.set}
                description={description}
                onDescriptionChange={description.set}
              />
            );
          }

          if (step() === 1) {
            return (
              <CreateImagesStep
                images={imageState.images}
                uploading={imageState.uploading}
                error={imageState.error}
                canManage={canManageImages()}
                onUpload={imageState.chooseImages}
                onSetCover={imageState.setCover}
                onMove={imageState.move}
                onRemove={imageState.remove}
              />
            );
          }

          if (step() === 2) {
            return (
              <CreateAttributesStep
                attributes={() => categoryAttributes() ?? []}
                loading={() => categoryAttributes.loading()}
                error={() => categoryAttributes.error()}
                values={attributeValues}
                errorMessage={(error) =>
                  apiErrorMessage(error, "类目参数加载失败", {
                    1005: "没有查看类目参数的权限",
                  })
                }
                onChange={setAttribute}
                onRetry={() => categoryAttributes.refetch()}
              />
            );
          }

          return (
            <View class="gap-2 rounded-xl border border-border bg-card p-6">
              <Text class="text-sm font-medium text-foreground">
                SKU 组合与提交将在下一刀接入
              </Text>
              <Text class="text-xs leading-5 text-muted-foreground">
                已准备：基础信息、{imageState.images().length} 张图、
                {() => (categoryAttributes() ?? []).length} 个参数。
              </Text>
            </View>
          );
        }}
      </Scroll>

      <CreateWizardFooter
        note={
          step() === 0
            ? "类目确定后不能修改"
            : step() === 1
              ? "图集保存后仍可在商品详情里编辑"
              : step() === 2
                ? "参数按类目定义后续还能编辑"
                : "提交后会创建为草稿"
        }
        showPrev={step() > 0}
        showNext={step() < 3}
        nextLabel="下一步"
        trailing="SKU 组合与提交在下一刀接入"
        onPrev={() => {
          pageError.set(null);
          step.update((value) => Math.max(0, value - 1));
        }}
        onNext={next}
      />
    </View>
  );
}
