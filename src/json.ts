export type EditorJsonPrimitive = string | number | boolean | null;
export type EditorJsonValue = EditorJsonPrimitive | EditorJsonObject | EditorJsonValue[];
export type EditorJsonObject = { [key: string]: EditorJsonValue };

export function isEditorRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function sortEditorJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortEditorJsonValue);
  }

  if (!isEditorRecord(value)) {
    return value;
  }

  const sortedValue: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    const sortedChild = sortEditorJsonValue(value[key]);
    if (key in Object.prototype) {
      Object.defineProperty(sortedValue, key, {
        configurable: true,
        enumerable: true,
        value: sortedChild,
        writable: true,
      });
    } else {
      sortedValue[key] = sortedChild;
    }
  }
  return sortedValue;
}

export function stableEditorJsonStringify(value: unknown): string {
  return JSON.stringify(sortEditorJsonValue(value));
}

export function stableEditorJsonFingerprint(value: unknown): string {
  return stableEditorJsonStringify(value);
}

export function createStableEditorJsonEquals<T>(): (left: T, right: T) => boolean {
  return isStableEditorJsonEqual;
}

/**
 * Whether both values have the same stable fingerprint. Comparing directly skips subtrees that two
 * document revisions share and stops at the first difference.
 */
function isStableEditorJsonEqual(leftInput: unknown, rightInput: unknown): boolean {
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

function areJsonRecordsEqual(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): boolean {
  for (const key of Object.keys(left)) {
    if (!isStableEditorJsonEqual(left[key], Object.hasOwn(right, key) ? right[key] : undefined)) {
      return false;
    }
  }
  // JSON omits keys without a value, so an extra key only matters when it has one.
  return Object.keys(right).every(
    (key) => Object.hasOwn(left, key) || toJsonComparable(right[key]) === undefined,
  );
}

/** Maps values JSON omits to `undefined` and numbers it cannot represent to `null`. */
function toJsonComparable(value: unknown): unknown {
  switch (typeof value) {
    case "function":
    case "symbol":
      return undefined;
    case "number":
      return Number.isFinite(value) ? value : null;
    default:
      return value;
  }
}

function needsJsonFingerprint(value: unknown): boolean {
  return typeof value === "bigint" || (isEditorRecord(value) && typeof value.toJSON === "function");
}
