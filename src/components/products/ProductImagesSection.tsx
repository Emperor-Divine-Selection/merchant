import { Picker, signal } from "nsh";

import { ApiError } from "../../api/client";
import {
  replaceMerchantProductImages,
  uploadMerchantProductImage,
} from "../../api/merchant-products";
import type {
  MerchantProductDetail,
  MerchantProductImageInput,
  ProductImage,
} from "../../api/types";
import { auth } from "../../stores/auth";
import { toast } from "../../stores/toast";
import { apiErrorMessage } from "../../utils/api-error";
import { ProductImagesPanel } from "./ProductImagesPanel";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function imageInputs(images: ProductImage[]): MerchantProductImageInput[] {
  return images.map((image, index) => ({
    image_key: image.image_key,
    sort_order: index,
    is_cover: image.is_cover,
  }));
}

export function ProductImagesSection(props: {
  detail: MerchantProductDetail;
  canManage: boolean;
  onSaved: (detail: MerchantProductDetail) => void;
  onRefresh: () => void;
}) {
  const images = signal<ProductImage[]>([...props.detail.images]);
  const baseline = signal<ProductImage[]>([...props.detail.images]);

  const uploading = signal(false);
  const saving = signal(false);
  const error = signal<string | null>(null);

  const dirty = () =>
    JSON.stringify(imageInputs(images())) !==
    JSON.stringify(imageInputs(baseline()));

  async function chooseImages() {
    if (uploading() || saving()) {
      return;
    }

    error.set(null);

    let picked;
    try {
      picked = await Picker.pickImages({
        multiple: true,
        maxDimension: 1600,
        quality: 0.9,
      });
    } catch {
      error.set("无法打开图片选择器");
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
          error.set(`${image.file.name} 超过 5 MB，已跳过`);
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
      error.set(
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

  async function save() {
    if (saving() || !dirty()) {
      return;
    }

    const list = images();
    if (list.length === 0) {
      error.set("至少需要一张商品图");
      return;
    }
    if (list.filter((image) => image.is_cover).length !== 1) {
      error.set("必须恰好有一张封面");
      return;
    }

    saving.set(true);
    error.set(null);

    try {
      const updated = await replaceMerchantProductImages(
        props.detail.id,
        imageInputs(list),
      );
      props.onSaved(updated);
      images.set([...updated.images]);
      baseline.set([...updated.images]);
      toast.success("商品图集已更新");
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 1006) {
        error.set("商品状态已经变化，正在刷新");
        props.onRefresh();
      } else {
        error.set(
          apiErrorMessage(failure, "保存商品图集失败", {
            1003: "图集不符合要求：至少 1 张、恰好 1 张封面",
            1005: "没有修改商品图集的权限",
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
    <ProductImagesPanel
      images={images}
      uploading={uploading}
      saving={saving}
      error={error}
      dirty={dirty}
      canManage={props.canManage}
      onUpload={chooseImages}
      onSetCover={setCover}
      onMove={moveImage}
      onRemove={removeImage}
      onSave={save}
    />
  );
}
