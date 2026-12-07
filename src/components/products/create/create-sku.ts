import { computed, signal } from "nsh";

import type { MerchantSkuCreateInput } from "../../../api/types";
import { parsePriceToCents } from "../../../utils/format";
import {
  buildSkuCombinations,
  type SkuCombination,
  type SkuDraft,
  type SpecGroupChoice,
} from "../../../utils/sku-combinations";

const EMPTY_DRAFT: SkuDraft = { price: "", original: "", code: "" };

export function createSkuState(groups: () => SpecGroupChoice[]) {
  const selectedGroupIds = signal<string[]>([]);
  const selectedValues = signal<Record<string, string[]>>({});
  const drafts = signal<Record<string, SkuDraft>>({});

  const combinations = computed((): SkuCombination[] => {
    const all = groups();
    const selected = selectedGroupIds()
      .map((id) => all.find((group) => group.id === id))
      .filter((group): group is SpecGroupChoice => group !== undefined);

    return buildSkuCombinations(selected, selectedValues());
  });

  function syncDrafts() {
    const list = combinations();
    drafts.update((map) => {
      const next: Record<string, SkuDraft> = {};
      for (const combination of list) {
        next[combination.key] = map[combination.key] ?? { ...EMPTY_DRAFT };
      }
      return next;
    });
  }

  function toggleGroup(groupId: string) {
    selectedGroupIds.update((list) =>
      list.includes(groupId)
        ? list.filter((id) => id !== groupId)
        : [...list, groupId],
    );
    selectedValues.update((map) => {
      if (map[groupId] !== undefined) {
        const next = { ...map };
        delete next[groupId];
        return next;
      }
      return { ...map, [groupId]: [] };
    });
    syncDrafts();
  }

  function toggleValue(groupId: string, valueId: string) {
    selectedValues.update((map) => {
      const current = map[groupId] ?? [];
      return {
        ...map,
        [groupId]: current.includes(valueId)
          ? current.filter((id) => id !== valueId)
          : [...current, valueId],
      };
    });
    syncDrafts();
  }

  function setDraft(key: string, field: keyof SkuDraft, value: string) {
    drafts.update((map) => ({
      ...map,
      [key]: { ...(map[key] ?? EMPTY_DRAFT), [field]: value },
    }));
  }

  function draft(key: string): SkuDraft {
    return drafts()[key] ?? EMPTY_DRAFT;
  }

  function validate(): string | null {
    const list = combinations();
    if (list.length === 0) {
      return "每个已选规格组至少选择一个值";
    }

    for (const combination of list) {
      const value = draft(combination.key);
      const price = parsePriceToCents(value.price);
      if (price === null || price === undefined) {
        return "请填写所有组合的售价，最多两位小数";
      }

      const original = parsePriceToCents(value.original);
      if (original === undefined) {
        return "划线价格式不正确，最多两位小数";
      }
      if (original !== null && original < price) {
        return "划线价不能低于现价";
      }
      if (value.code.trim().length > 64) {
        return "SKU 编码不能超过 64 个字符";
      }
    }

    return null;
  }

  function buildSkus(): MerchantSkuCreateInput[] {
    return combinations().map((combination) => {
      const value = draft(combination.key);
      const price = parsePriceToCents(value.price) ?? 0;
      const original = parsePriceToCents(value.original);

      return {
        sku_code: value.code.trim() || undefined,
        spec_value_ids: combination.valueIds,
        price_cents: price,
        original_price_cents: original ?? undefined,
      };
    });
  }

  return {
    selectedGroupIds,
    selectedValues,
    combinations,
    drafts,
    toggleGroup,
    toggleValue,
    setDraft,
    draft,
    validate,
    buildSkus,
  };
}
