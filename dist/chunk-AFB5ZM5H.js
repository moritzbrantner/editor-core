import {
  isEditorRecord
} from "./chunk-BKS7MGEC.js";

// src/patches/records.ts
function isPlainEditorRecord(value) {
  return isEditorRecord(value) && !Array.isArray(value);
}

// src/patches/apply.ts
function applyEditorPatch(value, patch, options = {}) {
  const owned = /* @__PURE__ */ new Set();
  return patch.reduce(
    (current, operation) => applyEditorPatchOperation(current, operation, options, owned),
    value
  );
}
function applyEditorPatchOperation(value, operation, options, owned) {
  if (operation.path.length === 0) {
    if (operation.op === "remove") {
      return void 0;
    }
    return operation.value;
  }
  const result = applyEditorPatchAtPath(value, operation, 0, options.strict === true, owned);
  return result.applied ? result.value : value;
}
function applyEditorPatchAtPath(current, operation, depth, strict, owned) {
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
function applyEditorPatchLeaf(current, segment, operation, strict, owned) {
  if (operation.op === "add" || operation.op === "replace") {
    return setEditorPatchChild(
      current,
      segment,
      operation.value,
      strict,
      owned,
      operation.op === "add"
    );
  }
  return removeEditorPatchChild(current, segment, strict, owned);
}
function getEditorPatchChild(current, segment) {
  if (Array.isArray(current) && typeof segment === "number" && segment >= 0 && segment < current.length) {
    return { exists: true, value: current[segment] };
  }
  if (isPlainEditorRecord(current) && typeof segment === "string" && Object.hasOwn(current, segment)) {
    return { exists: true, value: current[segment] };
  }
  return { exists: false, value: void 0 };
}
function setEditorPatchChild(current, segment, value, strict, owned, insert = false) {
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
        writable: true
      });
    } else {
      next[segment] = value;
    }
    return { applied: true, value: next };
  }
  assertEditorPatchPath(strict, [segment]);
  return { applied: false, value: current };
}
function removeEditorPatchChild(current, segment, strict, owned) {
  if (Array.isArray(current) && typeof segment === "number" && segment >= 0 && segment < current.length) {
    const next = ownEditorPatchArray(current, owned);
    next.splice(segment, 1);
    return { applied: true, value: next };
  }
  if (isPlainEditorRecord(current) && typeof segment === "string" && Object.hasOwn(current, segment)) {
    const next = ownEditorPatchRecord(current, owned);
    delete next[segment];
    return { applied: true, value: next };
  }
  assertEditorPatchPath(strict, [segment]);
  return { applied: false, value: current };
}
function ownEditorPatchArray(current, owned) {
  if (owned.has(current)) {
    return current;
  }
  const copy = [...current];
  owned.add(copy);
  return copy;
}
function ownEditorPatchRecord(current, owned) {
  if (owned.has(current)) {
    return current;
  }
  const copy = { ...current };
  owned.add(copy);
  return copy;
}
function assertEditorPatchPath(strict, path) {
  if (strict) {
    throw new Error(`Cannot apply editor patch at path "${path.join(".")}".`);
  }
}

// src/patches/diff.ts
function diffEditorJson(left, right, options = {}) {
  const patch = [];
  diffEditorJsonValue(left, right, [], patch, {
    equals: options.equals ?? Object.is,
    includeOldValues: options.includeOldValues ?? true
  });
  return patch;
}
function diffEditorJsonValue(left, right, path, patch, options) {
  if (options.equals(left, right)) {
    return;
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    diffEditorJsonArrays(left, right, path, patch, options);
    return;
  }
  if (isPlainEditorRecord(left) && isPlainEditorRecord(right)) {
    diffEditorJsonRecords(left, right, path, patch, options);
    return;
  }
  patch.push({
    op: "replace",
    path,
    value: right,
    ...options.includeOldValues ? { oldValue: left } : {}
  });
}
function diffEditorJsonArrays(left, right, path, patch, options) {
  const sharedLength = Math.min(left.length, right.length);
  for (let index = 0; index < sharedLength; index += 1) {
    diffEditorJsonValue(left[index], right[index], [...path, index], patch, options);
  }
  for (let index = left.length - 1; index >= right.length; index -= 1) {
    patch.push({
      op: "remove",
      path: [...path, index],
      ...options.includeOldValues ? { oldValue: left[index] } : {}
    });
  }
  for (let index = sharedLength; index < right.length; index += 1) {
    patch.push({ op: "add", path: [...path, index], value: right[index] });
  }
}
function diffEditorJsonRecords(left, right, path, patch, options) {
  const keys = /* @__PURE__ */ new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    const nextPath = [...path, key];
    if (!Object.hasOwn(right, key)) {
      patch.push({
        op: "remove",
        path: nextPath,
        ...options.includeOldValues ? { oldValue: left[key] } : {}
      });
      continue;
    }
    if (!Object.hasOwn(left, key)) {
      patch.push({ op: "add", path: nextPath, value: right[key] });
      continue;
    }
    diffEditorJsonValue(left[key], right[key], nextPath, patch, options);
  }
}

// src/patches/invert.ts
function invertEditorPatch(patch) {
  return [...patch].reverse().map((operation) => {
    if (operation.op === "add") {
      return { op: "remove", oldValue: operation.value, path: operation.path };
    }
    if (operation.op === "remove") {
      return { op: "add", path: operation.path, value: operation.oldValue };
    }
    return {
      op: "replace",
      oldValue: operation.value,
      path: operation.path,
      value: operation.oldValue
    };
  });
}
function isEditorPatchEmpty(patch) {
  return patch.length === 0;
}

// src/patches.ts
function diffEditorJson2(left, right, options) {
  return diffEditorJson(left, right, options);
}
function applyEditorPatch2(value, patch, options) {
  return applyEditorPatch(value, patch, options);
}
function invertEditorPatch2(patch) {
  return invertEditorPatch(patch);
}
function isEditorPatchEmpty2(patch) {
  return isEditorPatchEmpty(patch);
}

export {
  diffEditorJson2 as diffEditorJson,
  applyEditorPatch2 as applyEditorPatch,
  invertEditorPatch2 as invertEditorPatch,
  isEditorPatchEmpty2 as isEditorPatchEmpty
};
