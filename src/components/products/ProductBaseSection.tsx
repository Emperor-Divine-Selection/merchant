import { signal } from "nsh";

import { ApiError } from "../../api/client";
import { updateMerchantProduct } from "../../api/merchant-products";
import type {
  MerchantBrandOption,
  MerchantProductDetail,
} from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ProductEditForm } from "./ProductEditForm";

const MAX_NAME_CHARS = 255;
const MAX_SUBTITLE_CHARS = 255;

function charCount(value: string): number {
  return Array.from(value).length;
}

export function ProductBaseSection(props: {
  detail: MerchantProductDetail;
  brands: () => MerchantBrandOption[];
  canEdit: boolean;
  onSaved: (detail: MerchantProductDetail) => void;
  onRefresh: () => void;
}) {
  const initial = props.detail;

  const name = signal(initial.name);
  const subtitle = signal(initial.subtitle);
  const description = signal(initial.description);
  const brandId = signal(initial.brand?.id ?? "");

  const baseline = signal({
    name: initial.name,
    subtitle: initial.subtitle,
    description: initial.description,
    brandId: initial.brand?.id ?? "",
  });

  const saving = signal(false);
  const error = signal<string | null>(null);

  const dirty = () => {
    const saved = baseline();
    return (
      name() !== saved.name ||
      subtitle() !== saved.subtitle ||
      description() !== saved.description ||
      brandId() !== saved.brandId
    );
  };

  const brandOptions = (): MerchantBrandOption[] => {
    const list = props.brands();
    if (initial.brand && !list.some((brand) => brand.id === initial.brand?.id)) {
      return [
        ...list,
        {
          id: initial.brand.id,
          name: initial.brand.name,
          logo_url: "",
          sort_order: 0,
        },
      ];
    }
    return list;
  };

  async function save() {
    if (saving() || !dirty()) {
      return;
    }

    const value = name().trim();
    if (value === "") {
      error.set("商品名不能为空");
      return;
    }
    if (charCount(value) > MAX_NAME_CHARS) {
      error.set("商品名不能超过 255 个字符");
      return;
    }
    if (charCount(subtitle()) > MAX_SUBTITLE_CHARS) {
      error.set("副标题不能超过 255 个字符");
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      const updated = await updateMerchantProduct(props.detail.id, {
        name: value,
        subtitle: subtitle(),
        description: description(),
        brand_id: brandId(),
      });

      props.onSaved(updated);
      name.set(updated.name);
      subtitle.set(updated.subtitle);
      description.set(updated.description);
      brandId.set(updated.brand?.id ?? "");
      baseline.set({
        name: updated.name,
        subtitle: updated.subtitle,
        description: updated.description,
        brandId: updated.brand?.id ?? "",
      });
      toast.success("商品资料已更新");
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        error.set("商品状态已经变化，正在刷新");
        props.onRefresh();
      } else {
        error.set(
          apiErrorMessage(failure, "保存商品资料失败", {
            1003: "商品资料不合法，请检查名称和副标题长度",
            1005: "没有修改商品资料的权限",
          }),
        );
        if (failure instanceof ApiError && failure.code === 1002) {
          auth.refresh();
        }
      }
    } finally {
      saving.set(false);
    }
  }

  return (
    <ProductEditForm
      name={name}
      subtitle={subtitle}
      description={description}
      brandId={brandId}
      brands={brandOptions}
      canEdit={props.canEdit}
      dirty={dirty}
      saving={saving}
      error={error}
      onNameChange={name.set}
      onSubtitleChange={subtitle.set}
      onDescriptionChange={description.set}
      onBrandChange={brandId.set}
      onSave={save}
    />
  );
}
