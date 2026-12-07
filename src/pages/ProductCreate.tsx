import { Picker, resource, Scroll, signal, Text, View } from "nsh";

import { ApiError } from "../api/client";
import {
  listMerchantBrands,
  listMerchantCategories,
} from "../api/merchant-catalog";
import { uploadMerchantProductImage } from "../api/merchant-products";
import type { ProductImage } from "../api/types";
import { ListError } from "../components/list/ListError";
import { CreateBaseStep } from "../components/products/create/CreateBaseStep";
import { CreateImagesStep } from "../components/products/create/CreateImagesStep";
import {
  CreateStepper,
  CreateWizardFooter,
} from "../components/products/create/CreateWizardChrome";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";
import { flattenLeafCategories } from "../utils/category";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

  const images = signal<ProductImage[]>([]);
  const uploading = signal(false);
  const imageError = signal<string | null>(null);

  const canCreate = () =>
    auth.hasPermission("product.create") &&
    auth.hasPermission("product.price.edit");
  const canManageImages = () =>
    auth.hasPermission("product.images.manage");

  const categoryLeaves = () => flattenLeafCategories(categories() ?? []);

  async function chooseImages() {
    if (uploading()) {
      return;
    }

    imageError.set(null);

    let picked;
    try {
      picked = await Picker.pickImages({
        multiple: true,
        maxDimension: 1600,
        quality: 0.9,
      });
    } catch {
      imageError.set("无法打开图片选择器");
      return;
    }

    if (picked.length === 0) {
      return;
    }

    uploading.set(true);
    try {
      const next = [...images()];
      for (const image of picked) {
        if (image.file.size > MAX_IMAGE_BYTES) {
          imageError.set(`${image.file.name} 超过 5 MB，已跳过`);
          continue;
        }
        const uploaded = await uploadMerchantProductImage(image.file);
        next.push({
          image_key: uploaded.image_key,
          image_url: uploaded.image_url,
          sort_order: next.length,
          is_cover: next.length === 0,
        });
      }
      images.set(next);
    } catch (failure) {
      imageError.set(
        apiErrorMessage(failure, "图片上传失败", {
          1003: "图片格式或大小不符合要求",
          1005: "没有上传商品图的权限",
        }),
      );
      if (failure instanceof ApiError && failure.code === 1002) {
        auth.refresh();
      }
    } finally {
      uploading.set(false);
    }
  }

  function setCover(imageKey: string) {
    images.update((list) =>
      list.map((image) => ({
        ...image,
        is_cover: image.image_key === imageKey,
      })),
    );
  }

  function moveImage(index: number, offset: number) {
    const target = index + offset;
    images.update((list) => {
      if (target < 0 || target >= list.length) {
        return list;
      }
      const next = [...list];
      const [item] = next.splice(index, 1);
      if (item === undefined) {
        return list;
      }
      next.splice(target, 0, item);
      return next;
    });
  }

  function removeImage(imageKey: string) {
    images.update((list) => {
      const next = list.filter((image) => image.image_key !== imageKey);
      if (next.length > 0 && !next.some((image) => image.is_cover)) {
        return next.map((image, index) => ({
          ...image,
          is_cover: index === 0,
        }));
      }
      return next;
    });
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
      if (images().length === 0) {
        pageError.set("至少上传一张商品图");
        return;
      }
      if (images().filter((image) => image.is_cover).length !== 1) {
        pageError.set("必须恰好有一张封面");
        return;
      }
      pageError.set("参数和 SKU 步骤将在下一刀接入");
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
      <View class="flex-row items-end justify-between">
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
                onCategoryChange={categoryId.set}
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

          return (
            <CreateImagesStep
              images={images}
              uploading={uploading}
              error={imageError}
              canManage={canManageImages()}
              onUpload={chooseImages}
              onSetCover={setCover}
              onMove={moveImage}
              onRemove={removeImage}
            />
          );
        }}
      </Scroll>

      <CreateWizardFooter
        note={
          step() === 0
            ? "类目确定后不能修改"
            : "图集保存后仍可在商品详情里编辑"
        }
        showPrev={step() > 0}
        showNext={step() < 1}
        nextLabel="下一步"
        trailing="参数 / SKU / 提交在下一刀接入"
        onPrev={() => {
          pageError.set(null);
          step.update((value) => Math.max(0, value - 1));
        }}
        onNext={next}
      />
    </View>
  );
}
