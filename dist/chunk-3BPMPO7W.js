// src/constraints.ts
function createEditorConstraintIssue(options) {
  return {
    message: options.message,
    path: options.path ?? (options.entityId ? `entities.${options.entityId}` : "")
  };
}
function validateEditorEntityIssues(entities, validate) {
  return entities.flatMap((entity) => validate(entity));
}

export {
  createEditorConstraintIssue,
  validateEditorEntityIssues
};
