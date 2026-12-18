// src/tree.ts
function createEditorTreeState(options = {}) {
  return {
    expandedIds: normalizeExpandedIds(options.expandedIds),
    selectedId: options.selectedId ?? null
  };
}
function projectEditorTree(document, adapter, options = {}) {
  const root = adapter.getRoot(document);
  const state = createEditorTreeState(options.state);
  const nodesById = /* @__PURE__ */ new Map();
  const parentIdsById = /* @__PURE__ */ new Map();
  const items = [];
  collectEditorTreeNodes(root, null, nodesById, parentIdsById);
  collectVisibleEditorTreeItems(root, null, 0, state, options.state === void 0, items);
  return {
    root,
    items,
    nodesById,
    parentIdsById,
    state
  };
}
function selectEditorTreeNode(state, id) {
  return {
    ...state,
    expandedIds: normalizeExpandedIds(state.expandedIds),
    selectedId: id
  };
}
function expandEditorTreeNode(state, id) {
  return {
    ...state,
    expandedIds: normalizeExpandedIds([...state.expandedIds, id])
  };
}
function collapseEditorTreeNode(state, id) {
  return {
    ...state,
    expandedIds: normalizeExpandedIds(state.expandedIds.filter((expandedId) => expandedId !== id))
  };
}
function toggleEditorTreeNode(state, id) {
  return state.expandedIds.includes(id) ? collapseEditorTreeNode(state, id) : expandEditorTreeNode(state, id);
}
function getEditorTreeNodePath(projection, id) {
  if (!projection.parentIdsById.has(id)) {
    return [];
  }
  const path = [id];
  let parentId = projection.parentIdsById.get(id) ?? null;
  while (parentId) {
    path.unshift(parentId);
    parentId = projection.parentIdsById.get(parentId) ?? null;
  }
  return path;
}
function expandEditorTreeAncestors(state, projection, id) {
  const path = getEditorTreeNodePath(projection, id);
  return {
    ...state,
    expandedIds: normalizeExpandedIds([...state.expandedIds, ...path.slice(0, -1)])
  };
}
function selectAndRevealEditorTreeNode(state, projection, id) {
  return {
    ...expandEditorTreeAncestors(state, projection, id),
    selectedId: id
  };
}
function windowEditorTreeItems(items, options) {
  const start = Math.max(0, Math.trunc(options.start ?? 0));
  const end = Math.min(items.length, start + Math.max(0, Math.trunc(options.count)));
  return {
    end,
    items: items.slice(start, end),
    start,
    total: items.length
  };
}
function collectEditorTreeNodes(node, parentId, nodesById, parentIdsById) {
  validateEditorTreeNodeId(node.id);
  if (nodesById.has(node.id)) {
    throw new Error(`Duplicate editor tree node id "${node.id}".`);
  }
  nodesById.set(node.id, node);
  parentIdsById.set(node.id, parentId);
  for (const child of node.children ?? []) {
    collectEditorTreeNodes(child, node.id, nodesById, parentIdsById);
  }
}
function collectVisibleEditorTreeItems(node, parentId, depth, state, useDefaultExpansion, items) {
  const hasChildren = (node.children?.length ?? 0) > 0;
  const expanded = isEditorTreeNodeExpanded(node, state, useDefaultExpansion);
  items.push({
    node,
    depth,
    expanded,
    hasChildren,
    parentId,
    selected: node.selectable !== false && state.selectedId === node.id
  });
  if (!hasChildren || !expanded) {
    return;
  }
  for (const child of node.children ?? []) {
    collectVisibleEditorTreeItems(child, node.id, depth + 1, state, useDefaultExpansion, items);
  }
}
function isEditorTreeNodeExpanded(node, state, useDefaultExpansion) {
  return state.expandedIds.includes(node.id) || useDefaultExpansion && node.expandedByDefault === true;
}
function normalizeExpandedIds(ids) {
  return [...new Set(ids ?? [])].sort();
}
function validateEditorTreeNodeId(id) {
  if (typeof id !== "string" || id.length === 0) {
    throw new Error("Editor tree node ids must be non-empty strings.");
  }
}

export {
  createEditorTreeState,
  projectEditorTree,
  selectEditorTreeNode,
  expandEditorTreeNode,
  collapseEditorTreeNode,
  toggleEditorTreeNode,
  getEditorTreeNodePath,
  expandEditorTreeAncestors,
  selectAndRevealEditorTreeNode,
  windowEditorTreeItems
};
