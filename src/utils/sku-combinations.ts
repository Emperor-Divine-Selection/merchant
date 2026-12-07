export type SpecGroupChoice = {
  id: string;
  name: string;
  values: { id: string; value: string }[];
};

export type SkuCombination = {
  key: string;
  valueIds: string[];
  labels: string[];
};

export type SkuDraft = {
  price: string;
  original: string;
  code: string;
};

/**
 * 选中的规格组 → 笛卡尔积组合。
 * - 没有规格组：一个默认组合（默认单 SKU）
 * - 任一组没选值：没有组合
 */
export function buildSkuCombinations(
  groups: SpecGroupChoice[],
  selectedValues: Record<string, string[]>,
): SkuCombination[] {
  if (groups.length === 0) {
    return [{ key: "default", valueIds: [], labels: ["默认规格"] }];
  }

  let combinations: { valueIds: string[]; labels: string[] }[] = [
    { valueIds: [], labels: [] },
  ];

  for (const group of groups) {
    const ids = selectedValues[group.id] ?? [];
    if (ids.length === 0) {
      return [];
    }

    const values = ids
      .map((id) => group.values.find((value) => value.id === id))
      .filter((value): value is { id: string; value: string } => value !== undefined);

    combinations = combinations.flatMap((combination) =>
      values.map((value) => ({
        valueIds: [...combination.valueIds, value.id],
        labels: [...combination.labels, `${group.name}: ${value.value}`],
      })),
    );
  }

  return combinations.map((combination) => ({
    ...combination,
    key:
      [...combination.valueIds].sort().join(",") || "default",
  }));
}
