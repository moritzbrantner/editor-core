// src/entities.ts
function createEditorEntityDocument(entities, rootIds = entities.filter((entity) => entity.parentId === void 0 || entity.parentId === null).map((entity) => entity.id)) {
  const seenIds = /* @__PURE__ */ new Set();
  for (const entity of entities) {
    if (seenIds.has(entity.id)) {
      throw new Error(`Duplicate editor entity id "${entity.id}".`);
    }
    seenIds.add(entity.id);
  }
  return {
    entities: Object.fromEntries(entities.map((entity) => [entity.id, entity])),
    rootIds: [...rootIds]
  };
}
function getEditorEntity(document, id) {
  return document.entities[id] ?? null;
}
function isEditorEntityId(id) {
  return typeof id === "string" && id.length > 0;
}
function createUniqueEditorId(baseId, existingIds, options = {}) {
  const base = baseId.trim() || (options.fallback ?? "item");
  const hasId = (id) => Array.isArray(existingIds) ? existingIds.includes(id) : existingIds.has(id);
  if (!hasId(base)) {
    return base;
  }
  const separator = options.separator ?? "-";
  let index = options.startIndex ?? 2;
  while (hasId(`${base}${separator}${index}`)) {
    index += 1;
  }
  return `${base}${separator}${index}`;
}
function createIncrementingEditorIdFactory(options = {}) {
  let nextId = 1;
  return (prefix = options.prefix ?? "entity") => `${prefix}-${nextId++}`;
}

export {
  createEditorEntityDocument,
  getEditorEntity,
  isEditorEntityId,
  createUniqueEditorId,
  createIncrementingEditorIdFactory
};
