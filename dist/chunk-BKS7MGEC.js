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
  return isStableEditorJsonEqual;
}
function isStableEditorJsonEqual(leftInput, rightInput) {
  if (leftInput === rightInput) {
    return true;
  }
  const left = toJsonComparable(leftInput);
  const right = toJsonComparable(rightInput);
  if (left === right) {
    return true;
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) {
      return false;
    }
    for (let index = 0; index < left.length; index += 1) {
      if (!isStableEditorJsonEqual(left[index] ?? null, right[index] ?? null)) {
        return false;
      }
    }
    return true;
  }
  if (needsJsonFingerprint(left) || needsJsonFingerprint(right)) {
    return stableEditorJsonFingerprint(left) === stableEditorJsonFingerprint(right);
  }
  return isEditorRecord(left) && isEditorRecord(right) && areJsonRecordsEqual(left, right);
}
function areJsonRecordsEqual(left, right) {
  for (const key of Object.keys(left)) {
    if (!isStableEditorJsonEqual(left[key], Object.hasOwn(right, key) ? right[key] : void 0)) {
      return false;
    }
  }
  return Object.keys(right).every(
    (key) => Object.hasOwn(left, key) || toJsonComparable(right[key]) === void 0
  );
}
function toJsonComparable(value) {
  switch (typeof value) {
    case "function":
    case "symbol":
      return void 0;
    case "number":
      return Number.isFinite(value) ? value : null;
    default:
      return value;
  }
}
function needsJsonFingerprint(value) {
  return typeof value === "bigint" || isEditorRecord(value) && typeof value.toJSON === "function";
}

export {
  isEditorRecord,
  sortEditorJsonValue,
  stableEditorJsonStringify,
  stableEditorJsonFingerprint,
  createStableEditorJsonEquals
};
