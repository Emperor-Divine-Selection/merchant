import { expect, test } from "nsh/test";

import type { CategoryNode } from "./src/api/types";
import { flattenLeafCategories } from "./src/utils/category";

test("flattens only leaf categories with path labels", () => {
  const tree: CategoryNode[] = [
    {
      id: "digital",
      name: "数码",
      sort_order: 0,
      is_leaf: false,
      children: [
        {
          id: "phone",
          name: "手机",
          sort_order: 0,
          is_leaf: true,
          children: [],
        },
      ],
    },
    {
      id: "book",
      name: "图书",
      sort_order: 1,
      is_leaf: true,
      children: [],
    },
  ];

  expect(flattenLeafCategories(tree)).toEqual([
    { id: "phone", label: "数码 / 手机" },
    { id: "book", label: "图书" },
  ]);
});
