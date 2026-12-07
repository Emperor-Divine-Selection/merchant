import { signal } from "nsh";

/** 创建向导的基础信息状态；类目变化由页面决定是否清空参数。 */
export function createBaseState() {
  const categoryId = signal("");
  const brandId = signal("");
  const name = signal("");
  const subtitle = signal("");
  const description = signal("");

  function validate(): string | null {
    if (categoryId() === "") {
      return "请选择类目";
    }
    const value = name().trim();
    if (value === "") {
      return "商品名不能为空";
    }
    if (Array.from(value).length > 255) {
      return "商品名不能超过 255 个字符";
    }
    if (Array.from(subtitle()).length > 255) {
      return "副标题不能超过 255 个字符";
    }
    return null;
  }

  return {
    categoryId,
    brandId,
    name,
    subtitle,
    description,
    validate,
  };
}
