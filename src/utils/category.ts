import type { CategoryNode } from "../api/types";

export interface CategoryLeaf {
  id: string;
  label: string;
}

/**
 * 只保留叶子类目，label 带父级路径，方便在下拉框里区分同名类目。
 */
export function flattenLeafCategories(
  nodes: CategoryNode[],
  parents: string[] = [],
): CategoryLeaf[] {
  const leaves: CategoryLeaf[] = [];

  for (const node of nodes) {
    const path = [...parents, node.name];

    if (node.is_leaf) {
      leaves.push({ id: node.id, label: path.join(" / ") });
      continue;
    }

    leaves.push(...flattenLeafCategories(node.children, path));
  }

  return leaves;
}
