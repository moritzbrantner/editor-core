import { isEditorRecord } from "./json.js";

export type EditorParseIssue = {
  path: string;
  message: string;
};

export class EditorJsonParseError extends Error {
  issues: readonly EditorParseIssue[];

  constructor(issues: readonly EditorParseIssue[]) {
    super(issues.map((issue) => `${issue.path}: ${issue.message}`).join("; "));
    this.name = "EditorJsonParseError";
    this.issues = issues;
  }
}

export class EditorMigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EditorMigrationError";
  }
}

/**
 * Defines how a host editor document is normalized, read from unknown input, validated, and
 * identified inside a serialized envelope.
 *
 * `format` should be globally specific to the document type. `schemaVersion` is compared against
 * incoming envelopes before migrations run.
 */
export type EditorDocumentAdapter<TDocument> = {
  format: string;
  schemaVersion: number | string;
  normalize: (document: TDocument) => TDocument;
  read: (input: unknown, path?: string) => TDocument;
  validate?: (document: TDocument) => readonly EditorParseIssue[];
  unwrapLegacyEnvelope?: (input: Record<string, unknown>) => unknown | undefined;
};

export type SerializedEditorDocument<
  TDocument,
  TFormat extends string = string,
  TVersion extends number | string = number,
> = {
  format: TFormat;
  schemaVersion: TVersion;
  exportedAt?: string;
  metadata?: Record<string, unknown>;
  document: TDocument;
};

export type SerializeEditorDocumentOptions = {
  exportedAt?: string | Date | false;
  metadata?: Record<string, unknown>;
};

export type ReadEditorDocumentOptions<TDocument> = {
  migrations?: EditorDocumentMigrations<TDocument>;
  path?: string;
};

export type EditorDocumentMigration<TDocument> = (
  input: SerializedEditorDocument<unknown>,
  adapter: EditorDocumentAdapter<TDocument>,
) => SerializedEditorDocument<unknown> | unknown;

export type EditorDocumentMigrations<TDocument> = Record<
  string | number,
  EditorDocumentMigration<TDocument>
>;

const noEditorDocumentMigrations: EditorDocumentMigrations<unknown> = {};

export function serializeEditorDocument<
  TDocument,
  TFormat extends string = string,
  TVersion extends number | string = number,
>(
  document: TDocument,
  adapter: EditorDocumentAdapter<TDocument> & { format: TFormat; schemaVersion: TVersion },
  options: SerializeEditorDocumentOptions = {},
): SerializedEditorDocument<TDocument, TFormat, TVersion> {
  const serialized: SerializedEditorDocument<TDocument, TFormat, TVersion> = {
    format: adapter.format,
    schemaVersion: adapter.schemaVersion,
    document: adapter.normalize(document),
  };

  if (options.exportedAt !== false) {
    serialized.exportedAt =
      options.exportedAt instanceof Date
        ? options.exportedAt.toISOString()
        : (options.exportedAt ?? new Date().toISOString());
  }

  if (options.metadata) {
    serialized.metadata = options.metadata;
  }

  return serialized;
}

export function parseEditorDocumentJson<TDocument>(
  text: string,
  adapter: EditorDocumentAdapter<TDocument>,
  options: ReadEditorDocumentOptions<TDocument> = {},
): TDocument {
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    throw new EditorJsonParseError([{ path: options.path ?? "", message: "Invalid JSON." }]);
  }

  return readEditorDocument(input, adapter, options);
}

export function readEditorDocument<TDocument>(
  input: unknown,
  adapter: EditorDocumentAdapter<TDocument>,
  options: ReadEditorDocumentOptions<TDocument> = {},
): TDocument {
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

export function migrateEditorDocument<TDocument>(
  input: unknown,
  adapter: EditorDocumentAdapter<TDocument>,
  migrations: EditorDocumentMigrations<TDocument> = noEditorDocumentMigrations as EditorDocumentMigrations<TDocument>,
  seenVersions: ReadonlySet<string> = new Set(),
): unknown {
  let current = input;
  const seen = new Set(seenVersions);

  while (true) {
    if (!isEditorRecord(current)) {
      return current;
    }

    const legacyDocument = adapter.unwrapLegacyEnvelope?.(current);
    if (legacyDocument !== undefined) {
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
        `Migration cycle detected for ${adapter.format} schema version ${versionKey}.`,
      );
    }

    const migration = migrations[versionKey];
    if (!migration) {
      throw new EditorMigrationError(
        `Unsupported ${adapter.format} schema version ${String(current.schemaVersion)}.`,
      );
    }

    seen.add(versionKey);
    current = migration(current as SerializedEditorDocument<unknown>, adapter);
  }
}

function unwrapDocumentInput<TDocument>(
  input: unknown,
  adapter: EditorDocumentAdapter<TDocument>,
): unknown {
  if (!isEditorRecord(input)) {
    return input;
  }

  const legacyDocument = adapter.unwrapLegacyEnvelope?.(input);
  if (legacyDocument !== undefined) {
    return legacyDocument;
  }

  if (isSerializedEnvelope(input, adapter.format)) {
    return input.document;
  }

  return input;
}

function isSerializedEnvelope(input: Record<string, unknown>, format: string) {
  return input.format === format && "schemaVersion" in input && "document" in input;
}

/**
 * Options shared by the path-addressed input readers. `message` replaces the default issue message,
 * so a specialization can keep its own wording (for example `"Node id must be a non-empty string."`).
 */
export type EditorInputReadOptions = {
  message?: string;
};

/**
 * `true` rejects `""`; `"trimmed"` also rejects whitespace-only strings.
 */
export type EditorInputNonEmptyPolicy = boolean | "trimmed";

export type EditorInputStringReadOptions = EditorInputReadOptions & {
  nonEmpty?: EditorInputNonEmptyPolicy;
};

/**
 * Appends one segment to a dotted parse-issue path. An empty root yields the bare segment, so
 * readers can start at `""` and report `nodes.0.id` rather than `.nodes.0.id`.
 */
export function joinEditorParsePath(path: string, segment: string | number): string {
  return path ? `${path}.${segment}` : String(segment);
}

/** Throws an {@link EditorJsonParseError} carrying a single issue at `path`. */
export function throwEditorParseIssue(path: string, message: string): never {
  throw new EditorJsonParseError([{ path, message }]);
}

/** Reads a plain object (not an array or `null`) or throws a parse issue at `path`. */
export function requireEditorRecord(
  input: unknown,
  path: string,
  options: EditorInputReadOptions = {},
): Record<string, unknown> {
  if (!isEditorRecord(input)) {
    throwEditorParseIssue(path, options.message ?? "Expected object.");
  }
  return input;
}

/** Reads an array or throws a parse issue at `path`. */
export function requireEditorArray(
  input: unknown,
  path: string,
  options: EditorInputReadOptions = {},
): unknown[] {
  if (!Array.isArray(input)) {
    throwEditorParseIssue(path, options.message ?? "Expected array.");
  }
  return input;
}

/** Reads a string, optionally rejecting empty or whitespace-only values, or throws at `path`. */
export function requireEditorString(
  input: unknown,
  path: string,
  options: EditorInputStringReadOptions = {},
): string {
  if (typeof input !== "string" || !satisfiesNonEmptyPolicy(input, options.nonEmpty)) {
    throwEditorParseIssue(
      path,
      options.message ?? (options.nonEmpty ? "Expected non-empty string." : "Expected string."),
    );
  }
  return input;
}

/** Reads a finite number (rejecting `NaN` and infinities) or throws a parse issue at `path`. */
export function requireEditorFiniteNumber(
  input: unknown,
  path: string,
  options: EditorInputReadOptions = {},
): number {
  if (typeof input !== "number" || !Number.isFinite(input)) {
    throwEditorParseIssue(path, options.message ?? "Expected finite number.");
  }
  return input;
}

/** Reads a boolean or throws a parse issue at `path`. */
export function requireEditorBoolean(
  input: unknown,
  path: string,
  options: EditorInputReadOptions = {},
): boolean {
  if (typeof input !== "boolean") {
    throwEditorParseIssue(path, options.message ?? "Expected boolean.");
  }
  return input;
}

/**
 * Reads an array whose every element is a string satisfying `nonEmpty`. The issue is reported at
 * the array's own `path`; compose {@link requireEditorArray} with {@link requireEditorString} when
 * each element needs its own path.
 */
export function requireEditorStringArray(
  input: unknown,
  path: string,
  options: EditorInputStringReadOptions = {},
): string[] {
  if (
    !Array.isArray(input) ||
    !input.every(
      (item) => typeof item === "string" && satisfiesNonEmptyPolicy(item, options.nonEmpty),
    )
  ) {
    throwEditorParseIssue(
      path,
      options.message ??
        (options.nonEmpty ? "Expected array of non-empty strings." : "Expected string array."),
    );
  }
  return input as string[];
}

/**
 * Returns `undefined` for an absent (`undefined`) value and otherwise delegates to `read`, so any
 * required reader can be used for an optional field: `readOptionalEditorInput(input.label, path,
 * requireEditorString)`.
 */
export function readOptionalEditorInput<TValue>(
  input: unknown,
  path: string,
  read: (input: unknown, path: string) => TValue,
): TValue | undefined {
  return input === undefined ? undefined : read(input, path);
}

function satisfiesNonEmptyPolicy(value: string, policy: EditorInputNonEmptyPolicy | undefined) {
  if (!policy) {
    return true;
  }
  return (policy === "trimmed" ? value.trim() : value).length > 0;
}
