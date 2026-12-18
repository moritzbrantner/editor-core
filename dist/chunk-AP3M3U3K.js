// src/aspects.ts
function createEditorAspect(definition) {
  return definition;
}
function resolveEditorAspects(document, definitions, options = {}) {
  const revision = options.revision ?? (options.previous ? options.previous.revision + 1 : 0);
  const context = {
    document,
    origin: options.origin,
    revision
  };
  const aspects = {};
  for (const definition of definitions) {
    if (definition.id in aspects) {
      throw new Error(`Duplicate editor aspect id "${definition.id}".`);
    }
    const value = definition.derive(context);
    const previous = options.previous?.aspects[definition.id];
    const equals = definition.equals ?? Object.is;
    aspects[definition.id] = {
      id: definition.id,
      label: definition.label,
      value,
      changed: !previous || !equals(previous.value, value)
    };
  }
  return {
    aspects,
    document,
    origin: options.origin,
    revision
  };
}
function getEditorResolvedAspect(snapshot, id) {
  return snapshot.aspects[id] ?? null;
}

export {
  createEditorAspect,
  resolveEditorAspects,
  getEditorResolvedAspect
};
