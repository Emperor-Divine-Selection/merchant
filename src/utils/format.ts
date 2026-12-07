export function formatPrice(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}

export function formatPriceRange(
  minCents: number,
  maxCents: number,
  skuCount: number,
): string {
  if (skuCount <= 0 || (minCents <= 0 && maxCents <= 0)) {
    return "—";
  }
  if (minCents === maxCents) {
    return formatPrice(minCents);
  }
  return `${formatPrice(minCents)} – ${formatPrice(maxCents)}`;
}

/** 分 → 输入框里显示的元，保留两位。 */
export function priceInputValue(cents: number | null): string {
  return cents === null ? "" : (cents / 100).toFixed(2);
}

/** 元 → 分；空串返回 null，格式不对返回 undefined。 */
export function parsePriceToCents(
  raw: string,
): number | null | undefined {
  const value = raw.trim();
  if (value === "") {
    return null;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    return undefined;
  }
  return Math.round(Number(value) * 100);
}

export function formatDateTime(value: string): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("zh-CN", { hour12: false });
}
