// src/indexes.ts
function createEditorEntityIndexes(document) {
  const entitiesById = /* @__PURE__ */ new Map();
  const childrenByParentId = /* @__PURE__ */ new Map();
  const parentByChildId = /* @__PURE__ */ new Map();
  for (const id in document.entities) {
    if (!Object.hasOwn(document.entities, id)) {
      continue;
    }
    const entity = document.entities[id];
    entitiesById.set(entity.id, entity);
    const parentId = entity.parentId ?? null;
    parentByChildId.set(entity.id, parentId);
    pushMapArray(childrenByParentId, parentId, entity);
  }
  for (const children of childrenByParentId.values()) {
    children.sort(compareEditorEntityOrder);
  }
  const orderedRootIds = [...document.rootIds];
  orderedRootIds.sort(
    (leftId, rightId) => compareEditorEntityOrder(document.entities[leftId], document.entities[rightId])
  );
  return {
    childrenByParentId,
    entitiesById,
    orderedRootIds,
    parentByChildId
  };
}
function groupEditorValidationIssuesByEntityId(issues) {
  const issuesByEntityId = /* @__PURE__ */ new Map();
  for (const issue of issues) {
    const entityId = parseIssueEntityId(issue.path);
    if (entityId) {
      pushMapArray(issuesByEntityId, entityId, issue);
    }
  }
  return issuesByEntityId;
}
var editorEntityOrderCollator = new Intl.Collator(void 0, {
  numeric: true,
  sensitivity: "base"
});
function compareEditorEntityOrder(left, right) {
  if (!left || !right) {
    return left ? -1 : right ? 1 : 0;
  }
  const leftOrder = left.order ?? left.id;
  const rightOrder = right.order ?? right.id;
  if (Number.isFinite(leftOrder) && Number.isFinite(rightOrder)) {
    return Number(leftOrder) - Number(rightOrder);
  }
  return editorEntityOrderCollator.compare(String(leftOrder), String(rightOrder));
}
function pushMapArray(map, key, value) {
  let values = map.get(key);
  if (!values) {
    values = [];
    map.set(key, values);
  }
  values.push(value);
}
function parseIssueEntityId(path) {
  const match = /(?:^|\.|\[)entities(?:\.|\[['"]?)([^.'"\]]+)/u.exec(path);
  return match?.[1] ?? null;
}

export {
  createEditorEntityIndexes,
  groupEditorValidationIssuesByEntityId
};
