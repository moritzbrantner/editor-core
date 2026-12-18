// src/selection.ts
var emptyEditorSelection = { kind: "empty" };
function createEditorEntitySelection(ids, anchorId = ids.at(-1)) {
  return createNormalizedEditorEntitySelection(normalizeSelectionIds(ids), anchorId);
}
function getEditorSelectedEntityIds(selection) {
  if (!selection || selection.kind === "empty") {
    return [];
  }
  if (selection.kind === "entity") {
    return [...selection.ids];
  }
  return normalizeSelectionIds([selection.anchorId, selection.focusId]);
}
function isEditorEntitySelected(selection, id) {
  if (!selection || selection.kind === "empty") {
    return false;
  }
  if (selection.kind === "entity") {
    return selection.ids.includes(id);
  }
  return selection.anchorId === id || selection.focusId === id;
}
function addEditorEntityToSelection(selection, id) {
  return createEditorEntitySelection([...getEditorSelectedEntityIds(selection), id], id);
}
function removeEditorEntityFromSelection(selection, id) {
  return createEditorEntitySelection(
    getEditorSelectedEntityIds(selection).filter((selectedId) => selectedId !== id)
  );
}
function toggleEditorEntitySelection(selection, id) {
  return isEditorEntitySelected(selection, id) ? removeEditorEntityFromSelection(selection, id) : addEditorEntityToSelection(selection, id);
}
function normalizeEditorSelection(selection, exists) {
  if (!selection || selection.kind === "empty") {
    return emptyEditorSelection;
  }
  if (selection.kind === "entity") {
    const ids = [];
    const seen = /* @__PURE__ */ new Set();
    let anchorSurvived = false;
    for (const id of selection.ids) {
      if (typeof id !== "string" || id.length === 0 || seen.has(id) || !exists(id)) {
        continue;
      }
      seen.add(id);
      ids.push(id);
      if (id === selection.anchorId) {
        anchorSurvived = true;
      }
    }
    return createNormalizedEditorEntitySelection(
      ids,
      anchorSurvived ? selection.anchorId : void 0
    );
  }
  return exists(selection.anchorId) && exists(selection.focusId) ? selection : emptyEditorSelection;
}
function editorSelectionFromTreeNode(node) {
  const entityId = getTreeNodeEntityId(node);
  return entityId ? createEditorEntitySelection([entityId]) : emptyEditorSelection;
}
function getEditorSelectionPrimaryEntityId(selection) {
  const ids = getEditorSelectedEntityIds(selection);
  return ids.at(-1) ?? null;
}
function getEditorSelectionTreeNodeId(selection, mapEntityIdToTreeNodeId = (id) => id) {
  const id = getEditorSelectionPrimaryEntityId(selection);
  return id ? mapEntityIdToTreeNodeId(id) ?? null : null;
}
function getTreeNodeEntityId(node) {
  const metadata = node.metadata;
  if (isRecord(metadata) && typeof metadata.entityId === "string") {
    return metadata.entityId;
  }
  return node.id;
}
function normalizeSelectionIds(ids) {
  const normalizedIds = [];
  const seen = /* @__PURE__ */ new Set();
  for (const id of ids) {
    if (typeof id !== "string" || id.length === 0 || seen.has(id)) {
      continue;
    }
    seen.add(id);
    normalizedIds.push(id);
  }
  return normalizedIds;
}
function createNormalizedEditorEntitySelection(ids, anchorId) {
  if (ids.length === 0) {
    return emptyEditorSelection;
  }
  return {
    anchorId: anchorId && ids.includes(anchorId) ? anchorId : ids.at(-1),
    ids,
    kind: "entity"
  };
}
function isRecord(value) {
  return typeof value === "object" && value !== null;
}

export {
  emptyEditorSelection,
  createEditorEntitySelection,
  getEditorSelectedEntityIds,
  isEditorEntitySelected,
  addEditorEntityToSelection,
  removeEditorEntityFromSelection,
  toggleEditorEntitySelection,
  normalizeEditorSelection,
  editorSelectionFromTreeNode,
  getEditorSelectionPrimaryEntityId,
  getEditorSelectionTreeNodeId
};
