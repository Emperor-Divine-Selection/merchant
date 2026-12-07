import { expect, test } from "nsh/test";

import { createSkuState } from "./src/components/products/create/create-sku";
import { buildSkuCombinations } from "./src/utils/sku-combinations";

const groups = [
  {
    id: "color",
    name: "颜色",
    values: [
      { id: "black", value: "黑" },
      { id: "white", value: "白" },
    ],
  },
  {
    id: "size",
    name: "尺码",
    values: [
      { id: "s", value: "S" },
      { id: "m", value: "M" },
    ],
  },
];

test("builds a default combination without spec groups", () => {
  expect(buildSkuCombinations([], {})).toEqual([
    { key: "default", valueIds: [], labels: ["默认规格"] },
  ]);
});

test("builds the cartesian product of selected values", () => {
  const combinations = buildSkuCombinations(groups, {
    color: ["black", "white"],
    size: ["s"],
  });

  expect(combinations).toHaveLength(2);
  expect(combinations.map((item) => item.key).sort()).toEqual([
    "black,s",
    "s,white",
  ].sort());
  expect(combinations[0]?.labels).toEqual(["颜色: 黑", "尺码: S"]);
});

test("returns nothing when a selected group has no value", () => {
  expect(
    buildSkuCombinations(groups, { color: ["black"], size: [] }),
  ).toEqual([]);
});

test("validates drafts and builds SKU payloads", () => {
  const state = createSkuState(() => groups);
  state.toggleGroup("color");
  state.toggleGroup("size");
  state.toggleValue("color", "black");
  state.toggleValue("size", "s");

  expect(state.combinations()).toHaveLength(1);
  const key = state.combinations()[0]?.key;
  if (key === undefined) {
    throw new Error("expected a combination");
  }

  expect(state.validate()).toBe("请填写所有组合的售价，最多两位小数");

  state.setDraft(key, "price", "19.90");
  state.setDraft(key, "original", "29.90");
  state.setDraft(key, "code", "BLACK-S");

  expect(state.validate()).toBeNull();
  expect(state.buildSkus()).toEqual([
    {
      sku_code: "BLACK-S",
      spec_value_ids: ["black", "s"],
      price_cents: 1990,
      original_price_cents: 2990,
    },
  ]);
});

