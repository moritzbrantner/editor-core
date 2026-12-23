import {
  isEditorRecord
} from "./chunk-BKS7MGEC.js";

// src/serialization.ts
var EditorJsonParseError = class extends Error {
  issues;
  constructor(issues) {
    super(issues.map((issue) => `${issue.path}: ${issue.message}`).join("; "));
    this.name = "EditorJsonParseError";
    this.issues = issues;
  }
};
var EditorMigrationError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "EditorMigrationError";
  }
};
var noEditorDocumentMigrations = {};
function serializeEditorDocument(document, adapter, options = {}) {
  const serialized = {
    format: adapter.format,
    schemaVersion: adapter.schemaVersion,
    document: adapter.normalize(document)
  };
  if (options.exportedAt !== false) {
    serialized.exportedAt = options.exportedAt instanceof Date ? options.exportedAt.toISOString() : options.exportedAt ?? (/* @__PURE__ */ new Date()).toISOString();
  }
  if (options.metadata) {
    serialized.metadata = options.metadata;
  }
  return serialized;
}
function parseEditorDocumentJson(text, adapter, options = {}) {
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new EditorJsonParseError([{ path: options.path ?? "", message: "Invalid JSON." }]);
  }
  return readEditorDocument(input, adapter, options);
}
function readEditorDocument(input, adapter, options = {}) {
  const migrated = migrateEditorDocument(input, adapter, options.migrations);
  const documentInput = unwrapDocumentInput(migrated, adapter);
  const document = adapter.normalize(adapter.read(documentInput, options.path ?? ""));
  const validate = adapter.validate;
  if (validate) {
    const issues = validate(document);
    if (issues.length > 0) {
      throw new EditorJsonParseError(issues);
    }
  }
  return document;
}
function migrateEditorDocument(input, adapter, migrations = noEditorDocumentMigrations, seenVersions = /* @__PURE__ */ new Set()) {
  let current = input;
  const seen = new Set(seenVersions);
  while (true) {
    if (!isEditorRecord(current)) {
      return current;
    }
    const legacyDocument = adapter.unwrapLegacyEnvelope?.(current);
    if (legacyDocument !== void 0) {
      return legacyDocument;
    }
    if (!isSerializedEnvelope(current, adapter.format)) {
      return current;
    }
    if (current.schemaVersion === adapter.schemaVersion) {
      return current;
    }
    const versionKey = String(current.schemaVersion);
    if (seen.has(versionKey)) {
      throw new EditorMigrationError(
        `Migration cycle detected for ${adapter.format} schema version ${versionKey}.`
      );
    }
    const migration = migrations[versionKey];
    if (!migration) {
      throw new EditorMigrationError(
        `Unsupported ${adapter.format} schema version ${String(current.schemaVersion)}.`
      );
    }
    seen.add(versionKey);
    current = migration(current, adapter);
  }
}
function unwrapDocumentInput(input, adapter) {
  if (!isEditorRecord(input)) {
    return input;
  }
  const legacyDocument = adapter.unwrapLegacyEnvelope?.(input);
  if (legacyDocument !== void 0) {
    return legacyDocument;
  }
  if (isSerializedEnvelope(input, adapter.format)) {
    return input.document;
  }
  return input;
}
function isSerializedEnvelope(input, format) {
  return input.format === format && "schemaVersion" in input && "document" in input;
}
function joinEditorParsePath(path, segment) {
  return path ? `${path}.${segment}` : String(segment);
}
function throwEditorParseIssue(path, message) {
  throw new EditorJsonParseError([{ path, message }]);
}
function requireEditorRecord(input, path, options = {}) {
  if (!isEditorRecord(input)) {
    throwEditorParseIssue(path, options.message ?? "Expected object.");
  }
  return input;
}
function requireEditorArray(input, path, options = {}) {
  if (!Array.isArray(input)) {
    throwEditorParseIssue(path, options.message ?? "Expected array.");
  }
  return input;
}
function requireEditorString(input, path, options = {}) {
  if (typeof input !== "string" || !satisfiesNonEmptyPolicy(input, options.nonEmpty)) {
    throwEditorParseIssue(
      path,
      options.message ?? (options.nonEmpty ? "Expected non-empty string." : "Expected string.")
    );
  }
  return input;
}
function requireEditorFiniteNumber(input, path, options = {}) {
  if (typeof input !== "number" || !Number.isFinite(input)) {
    throwEditorParseIssue(path, options.message ?? "Expected finite number.");
  }
  return input;
}
function requireEditorBoolean(input, path, options = {}) {
  if (typeof input !== "boolean") {
    throwEditorParseIssue(path, options.message ?? "Expected boolean.");
  }
  return input;
}
function requireEditorStringArray(input, path, options = {}) {
  if (!Array.isArray(input) || !input.every(
    (item) => typeof item === "string" && satisfiesNonEmptyPolicy(item, options.nonEmpty)
  )) {
    throwEditorParseIssue(
      path,
      options.message ?? (options.nonEmpty ? "Expected array of non-empty strings." : "Expected string array.")
    );
  }
  return input;
}
function readOptionalEditorInput(input, path, read) {
  return input === void 0 ? void 0 : read(input, path);
}
function satisfiesNonEmptyPolicy(value, policy) {
  if (!policy) {
    return true;
  }
  return (policy === "trimmed" ? value.trim() : value).length > 0;
}

export {
  EditorJsonParseError,
  EditorMigrationError,
  serializeEditorDocument,
  parseEditorDocumentJson,
  readEditorDocument,
  migrateEditorDocument,
  joinEditorParsePath,
  throwEditorParseIssue,
  requireEditorRecord,
  requireEditorArray,
  requireEditorString,
  requireEditorFiniteNumber,
  requireEditorBoolean,
  requireEditorStringArray,
  readOptionalEditorInput
};
