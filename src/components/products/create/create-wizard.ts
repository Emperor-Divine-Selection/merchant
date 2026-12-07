import { resource, signal } from "nsh";

import {
  listMerchantBrands,
  listMerchantCategories,
  listMerchantCategoryAttributes,
  listMerchantSpecGroups,
} from "../../../api/merchant-catalog";
import { auth } from "../../../stores/auth";
import { toast } from "../../../stores/toast";
import { flattenLeafCategories } from "../../../utils/category";
import { createBaseState } from "./create-base";
import { createImagesState } from "./create-images";
import { createSkuState } from "./create-sku";
import { submitCreateProduct } from "./create-submit";

/** 创建向导的全部状态与步骤编排；页面只负责渲染。 */
export function createWizardState(onCreated: (productId: string) => void) {
  const categories = resource(() => listMerchantCategories());
  const brands = resource(() => listMerchantBrands());

  const step = signal(0);
  const pageError = signal<string | null>(null);
  const submitting = signal(false);

  const base = createBaseState();
  const attributeValues = signal<Record<string, string>>({});

  const categoryAttributes = resource(
    () => base.categoryId(),
    (id) =>
      id === ""
        ? Promise.resolve([])
        : listMerchantCategoryAttributes(id),
  );

  const imageState = createImagesState();
  const specGroups = resource(() => listMerchantSpecGroups());

  const skuGroups = () =>
    (specGroups() ?? []).map((group) => ({
      id: group.id,
      name: group.name,
      values: group.values.map((value) => ({
        id: value.id,
        value: value.value,
      })),
    }));

  const skuState = createSkuState(skuGroups);

  const canCreate = () =>
    auth.hasPermission("product.create") &&
    auth.hasPermission("product.price.edit");
  const canManageImages = () =>
    auth.hasPermission("product.images.manage");

  const categoryLeaves = () => flattenLeafCategories(categories() ?? []);

  function changeCategory(value: string) {
    if (base.categoryId() === value) {
      return;
    }
    base.categoryId.set(value);
    attributeValues.set({});
    pageError.set(null);
  }

  function setAttribute(attributeId: string, value: string) {
    attributeValues.update((map) => ({ ...map, [attributeId]: value }));
  }

  async function submit() {
    if (submitting()) {
      return;
    }

    const list = categoryAttributes();
    if (list === undefined) {
      pageError.set("参数还在加载，请稍候");
      return;
    }

    const skuProblem = skuState.validate();
    if (skuProblem !== null) {
      pageError.set(skuProblem);
      return;
    }

    submitting.set(true);
    pageError.set(null);

    const result = await submitCreateProduct({
      categoryId: base.categoryId(),
      brandId: base.brandId(),
      name: base.name(),
      subtitle: base.subtitle(),
      description: base.description(),
      attributes: list,
      attributeValues: attributeValues(),
      images: imageState.images(),
      skus: skuState.buildSkus(),
    });

    submitting.set(false);

    if ("error" in result) {
      pageError.set(result.error);
      return;
    }

    toast.success("商品已创建", "已保存为草稿");
    onCreated(result.id);
  }

  function next() {
    pageError.set(null);

    if (step() === 0) {
      const problem = base.validate();
      if (problem !== null) {
        pageError.set(problem);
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
      return;
    }

    if (step() === 3) {
      void submit();
    }
  }

  function previous() {
    pageError.set(null);
    step.update((value) => Math.max(0, value - 1));
  }

  return {
    step,
    pageError,
    submitting,
    categories,
    brands,
    base,
    attributeValues,
    categoryAttributes,
    imageState,
    specGroups,
    skuGroups,
    skuState,
    canCreate,
    canManageImages,
    categoryLeaves,
    changeCategory,
    setAttribute,
    next,
    previous,
  };
}
