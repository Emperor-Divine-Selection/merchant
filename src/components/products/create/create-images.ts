import { Picker, signal } from "nsh";

import { ApiError } from "../../../api/client";
import { uploadMerchantProductImage } from "../../../api/merchant-products";
import type { ProductImage } from "../../../api/types";
import { auth } from "../../../stores/auth";
import { apiErrorMessage } from "../../../utils/api-error";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** 创建向导的本地图集状态；商品还不存在，图片先上传拿 key。 */
export function createImagesState() {
  const images = signal<ProductImage[]>([]);
  const uploading = signal(false);
  const error = signal<string | null>(null);

  async function chooseImages() {
    if (uploading()) {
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

  function move(index: number, offset: number) {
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

  function remove(imageKey: string) {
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

  return {
    images,
    uploading,
    error,
    chooseImages,
    setCover,
    move,
    remove,
  };
}
