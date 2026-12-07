import { ApiError } from "../../../api/client";
import { createMerchantProduct } from "../../../api/merchant-products";
import type {
  CategoryAttribute,
  MerchantProductAttributeInput,
  ProductImage,
  MerchantSkuCreateInput,
} from "../../../api/types";
import { auth } from "../../../stores/auth";
import { apiErrorMessage } from "../../../utils/api-error";

export type CreateSubmitInput = {
  categoryId: string;
  brandId: string;
  name: string;
  subtitle: string;
  description: string;
  attributes: CategoryAttribute[];
  attributeValues: Record<string, string>;
  images: ProductImage[];
  skus: MerchantSkuCreateInput[];
};

/** 校验参数和图集，构造创建请求体并提交。 */
export async function submitCreateProduct(
  input: CreateSubmitInput,
): Promise<{ id: string } | { error: string }> {
  const attributes: MerchantProductAttributeInput[] = [];

  for (const attribute of input.attributes) {
    const raw = (input.attributeValues[attribute.id] ?? "").trim();
    if (raw === "") {
      if (attribute.is_required) {
        return { error: `请填写参数：${attribute.name}` };
      }
      continue;
    }
    attributes.push(
      attribute.input_type === "select"
        ? { attribute_id: attribute.id, option_id: raw }
        : { attribute_id: attribute.id, value_text: raw },
    );
  }

  if (input.images.length === 0) {
    return { error: "至少上传一张商品图" };
  }
  if (input.images.filter((image) => image.is_cover).length !== 1) {
    return { error: "必须恰好有一张封面" };
  }

  try {
    const created = await createMerchantProduct({
      category_id: input.categoryId,
      brand_id: input.brandId || undefined,
      name: input.name.trim(),
      subtitle: input.subtitle,
      description: input.description,
      images: input.images.map((image, index) => ({
        image_key: image.image_key,
        sort_order: index,
        is_cover: image.is_cover,
      })),
      attributes,
      skus: input.skus,
    });
    return { id: created.id };
  } catch (failure) {
    if (
      failure instanceof ApiError &&
      (failure.code === 1002 || failure.code === 1008)
    ) {
      auth.refresh();
    }

    return {
      error: apiErrorMessage(failure, "创建商品失败，请稍后重试", {
        1003: "商品资料不完整，请检查必填项和 SKU",
        1005: "没有创建商品的权限",
        1006: "类目或品牌状态已经变化，请重新选择",
      }),
    };
  }
}
