import { isPlainEditorRecord } from "./records.js";
import type {
  ApplyEditorPatchOptions,
  EditorPatch,
  EditorPatchOperation,
  EditorPatchPath,
} from "./types.js";

type OwnedContainers = Set<unknown>;

export function applyEditorPatch(
  value: unknown,
  patch: EditorPatch,
  options: ApplyEditorPatchOptions = {},
): unknown {
  // Containers this call created. They are changed in place, so a patch copies each one only once.
  const owned: OwnedContainers = new Set();
  return patch.reduce(
    (current, operation) => applyEditorPatchOperation(current, operation, options, owned),
    value,
  );
}

function applyEditorPatchOperation(
  value: unknown,
  operation: EditorPatchOperation,
  options: ApplyEditorPatchOptions,
  owned: OwnedContainers,
): unknown {
  if (operation.path.length === 0) {
    if (operation.op === "remove") {
      return undefined;
    }
    return operation.value;
  }

  const result = applyEditorPatchAtPath(value, operation, 0, options.strict === true, owned);
  return result.applied ? result.value : value;
}

function applyEditorPatchAtPath(
  current: unknown,
  operation: EditorPatchOperation,
  depth: number,
  strict: boolean,
  owned: OwnedContainers,
): { applied: boolean; value: unknown } {
  const segment = operation.path[depth];
  const leaf = depth === operation.path.length - 1;

  if (leaf) {
    return applyEditorPatchLeaf(current, segment, operation, strict, owned);
  }

  const child = getEditorPatchChild(current, segment);
  if (!child.exists) {
    assertEditorPatchPath(strict, operation.path);
    return { applied: false, value: current };
  }

  const nextChild = applyEditorPatchAtPath(child.value, operation, depth + 1, strict, owned);
  if (!nextChild.applied) {
    return { applied: false, value: current };
  }

  return setEditorPatchChild(current, segment, nextChild.value, strict, owned);
}

function applyEditorPatchLeaf(
  current: unknown,
  segment: string | number,
  operation: EditorPatchOperation,
  strict: boolean,
  owned: OwnedContainers,
): { applied: boolean; value: unknown } {
  if (operation.op === "add" || operation.op === "replace") {
    return setEditorPatchChild(
      current,
      segment,
      operation.value,
      strict,
      owned,
      operation.op === "add",
    );
  }

  return removeEditorPatchChild(current, segment, strict, owned);
}

function getEditorPatchChild(
  current: unknown,
  segment: string | number,
): { exists: boolean; value: unknown } {
  if (
    Array.isArray(current) &&
    typeof segment === "number" &&
    segment >= 0 &&
    segment < current.length
  ) {
    return { exists: true, value: current[segment] };
  }

  if (
    isPlainEditorRecord(current) &&
    typeof segment === "string" &&
    Object.hasOwn(current, segment)
  ) {
    return { exists: true, value: current[segment] };
  }

  return { exists: false, value: undefined };
}

function setEditorPatchChild(
  current: unknown,
  segment: string | number,
  value: unknown,
  strict: boolean,
  owned: OwnedContainers,
  insert = false,
): { applied: boolean; value: unknown } {
  if (Array.isArray(current) && typeof segment === "number") {
    if (segment < 0 || segment > current.length) {
      assertEditorPatchPath(strict, [segment]);
      return { applied: false, value: current };
    }

    const next = ownEditorPatchArray(current, owned);
    if (insert) {
      next.splice(segment, 0, value);
    } else {
      next[segment] = value;
    }
    return { applied: true, value: next };
  }

  if (isPlainEditorRecord(current) && typeof segment === "string") {
    const next = ownEditorPatchRecord(current, owned);
    if (segment in Object.prototype) {
      Object.defineProperty(next, segment, {
        configurable: true,
        enumerable: true,
        value,
        writable: true,
      });
    } else {
      next[segment] = value;
    }
    return { applied: true, value: next };
  }

  assertEditorPatchPath(strict, [segment]);
  return { applied: false, value: current };
}

function removeEditorPatchChild(
  current: unknown,
  segment: string | number,
  strict: boolean,
  owned: OwnedContainers,
): { applied: boolean; value: unknown } {
  if (
    Array.isArray(current) &&
    typeof segment === "number" &&
    segment >= 0 &&
    segment < current.length
  ) {
    const next = ownEditorPatchArray(current, owned);
    next.splice(segment, 1);
    return { applied: true, value: next };
  }

  if (
    isPlainEditorRecord(current) &&
    typeof segment === "string" &&
    Object.hasOwn(current, segment)
  ) {
    const next = ownEditorPatchRecord(current, owned);
    delete next[segment];
    return { applied: true, value: next };
  }

  assertEditorPatchPath(strict, [segment]);
  return { applied: false, value: current };
}

function ownEditorPatchArray(current: unknown[], owned: OwnedContainers): unknown[] {
  if (owned.has(current)) {
    return current;
  }
  const copy = [...current];
  owned.add(copy);
  return copy;
}

function ownEditorPatchRecord(
  current: Record<string, unknown>,
  owned: OwnedContainers,
): Record<string, unknown> {
  if (owned.has(current)) {
    return current;
  }
  const copy = { ...current };
  owned.add(copy);
  return copy;
}

function assertEditorPatchPath(strict: boolean, path: EditorPatchPath): void {
  if (strict) {
    throw new Error(`Cannot apply editor patch at path "${path.join(".")}".`);
  }
}
