// src/json.ts
function isEditorRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function sortEditorJsonValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortEditorJsonValue);
  }
  if (!isEditorRecord(value)) {
    return value;
  }
  const sortedValue = {};
  for (const key of Object.keys(value).sort()) {
    const sortedChild = sortEditorJsonValue(value[key]);
    if (key in Object.prototype) {
      Object.defineProperty(sortedValue, key, {
        configurable: true,
        enumerable: true,
        value: sortedChild,
        writable: true
      });
    } else {
      sortedValue[key] = sortedChild;
    }
  }
  return sortedValue;
}
function stableEditorJsonStringify(value) {
  return JSON.stringify(sortEditorJsonValue(value));
}
function stableEditorJsonFingerprint(value) {
  return stableEditorJsonStringify(value);
}
function createStableEditorJsonEquals() {
  return (left, right) => stableEditorJsonFingerprint(left) === stableEditorJsonFingerprint(right);
}

export {
  isEditorRecord,
  sortEditorJsonValue,
  stableEditorJsonStringify,
  stableEditorJsonFingerprint,
  createStableEditorJsonEquals
};
