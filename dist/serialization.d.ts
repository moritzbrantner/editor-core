type EditorParseIssue = {
    path: string;
    message: string;
};
declare class EditorJsonParseError extends Error {
    issues: readonly EditorParseIssue[];
    constructor(issues: readonly EditorParseIssue[]);
}
declare class EditorMigrationError extends Error {
    constructor(message: string);
}
/**
 * Defines how a host editor document is normalized, read from unknown input, validated, and
 * identified inside a serialized envelope.
 *
 * `format` should be globally specific to the document type. `schemaVersion` is compared against
 * incoming envelopes before migrations run.
 */
type EditorDocumentAdapter<TDocument> = {
    format: string;
    schemaVersion: number | string;
    normalize: (document: TDocument) => TDocument;
    read: (input: unknown, path?: string) => TDocument;
    validate?: (document: TDocument) => readonly EditorParseIssue[];
    unwrapLegacyEnvelope?: (input: Record<string, unknown>) => unknown | undefined;
};
type SerializedEditorDocument<TDocument, TFormat extends string = string, TVersion extends number | string = number> = {
    format: TFormat;
    schemaVersion: TVersion;
    exportedAt?: string;
    metadata?: Record<string, unknown>;
    document: TDocument;
};
type SerializeEditorDocumentOptions = {
    exportedAt?: string | Date | false;
    metadata?: Record<string, unknown>;
};
type ReadEditorDocumentOptions<TDocument> = {
    migrations?: EditorDocumentMigrations<TDocument>;
    path?: string;
};
type EditorDocumentMigration<TDocument> = (input: SerializedEditorDocument<unknown>, adapter: EditorDocumentAdapter<TDocument>) => SerializedEditorDocument<unknown> | unknown;
type EditorDocumentMigrations<TDocument> = Record<string | number, EditorDocumentMigration<TDocument>>;
declare function serializeEditorDocument<TDocument, TFormat extends string = string, TVersion extends number | string = number>(document: TDocument, adapter: EditorDocumentAdapter<TDocument> & {
    format: TFormat;
    schemaVersion: TVersion;
}, options?: SerializeEditorDocumentOptions): SerializedEditorDocument<TDocument, TFormat, TVersion>;
declare function parseEditorDocumentJson<TDocument>(text: string, adapter: EditorDocumentAdapter<TDocument>, options?: ReadEditorDocumentOptions<TDocument>): TDocument;
declare function readEditorDocument<TDocument>(input: unknown, adapter: EditorDocumentAdapter<TDocument>, options?: ReadEditorDocumentOptions<TDocument>): TDocument;
declare function migrateEditorDocument<TDocument>(input: unknown, adapter: EditorDocumentAdapter<TDocument>, migrations?: EditorDocumentMigrations<TDocument>, seenVersions?: ReadonlySet<string>): unknown;
/**
 * Options shared by the path-addressed input readers. `message` replaces the default issue message,
 * so a specialization can keep its own wording (for example `"Node id must be a non-empty string."`).
 */
type EditorInputReadOptions = {
    message?: string;
};
/**
 * `true` rejects `""`; `"trimmed"` also rejects whitespace-only strings.
 */
type EditorInputNonEmptyPolicy = boolean | "trimmed";
type EditorInputStringReadOptions = EditorInputReadOptions & {
    nonEmpty?: EditorInputNonEmptyPolicy;
};
/**
 * Appends one segment to a dotted parse-issue path. An empty root yields the bare segment, so
 * readers can start at `""` and report `nodes.0.id` rather than `.nodes.0.id`.
 */
declare function joinEditorParsePath(path: string, segment: string | number): string;
/** Throws an {@link EditorJsonParseError} carrying a single issue at `path`. */
declare function throwEditorParseIssue(path: string, message: string): never;
/** Reads a plain object (not an array or `null`) or throws a parse issue at `path`. */
declare function requireEditorRecord(input: unknown, path: string, options?: EditorInputReadOptions): Record<string, unknown>;
/** Reads an array or throws a parse issue at `path`. */
declare function requireEditorArray(input: unknown, path: string, options?: EditorInputReadOptions): unknown[];
/** Reads a string, optionally rejecting empty or whitespace-only values, or throws at `path`. */
declare function requireEditorString(input: unknown, path: string, options?: EditorInputStringReadOptions): string;
/** Reads a finite number (rejecting `NaN` and infinities) or throws a parse issue at `path`. */
declare function requireEditorFiniteNumber(input: unknown, path: string, options?: EditorInputReadOptions): number;
/** Reads a boolean or throws a parse issue at `path`. */
declare function requireEditorBoolean(input: unknown, path: string, options?: EditorInputReadOptions): boolean;
/**
 * Reads an array whose every element is a string satisfying `nonEmpty`. The issue is reported at
 * the array's own `path`; compose {@link requireEditorArray} with {@link requireEditorString} when
 * each element needs its own path.
 */
declare function requireEditorStringArray(input: unknown, path: string, options?: EditorInputStringReadOptions): string[];
/**
 * Returns `undefined` for an absent (`undefined`) value and otherwise delegates to `read`, so any
 * required reader can be used for an optional field: `readOptionalEditorInput(input.label, path,
 * requireEditorString)`.
 */
declare function readOptionalEditorInput<TValue>(input: unknown, path: string, read: (input: unknown, path: string) => TValue): TValue | undefined;

export { type EditorDocumentAdapter, type EditorDocumentMigration, type EditorDocumentMigrations, type EditorInputNonEmptyPolicy, type EditorInputReadOptions, type EditorInputStringReadOptions, EditorJsonParseError, EditorMigrationError, type EditorParseIssue, type ReadEditorDocumentOptions, type SerializeEditorDocumentOptions, type SerializedEditorDocument, joinEditorParsePath, migrateEditorDocument, parseEditorDocumentJson, readEditorDocument, readOptionalEditorInput, requireEditorArray, requireEditorBoolean, requireEditorFiniteNumber, requireEditorRecord, requireEditorString, requireEditorStringArray, serializeEditorDocument, throwEditorParseIssue };
