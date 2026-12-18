type EditorConformanceCapability = "transition" | "normalization" | "history" | "serialization" | "migration" | "persistence" | "import" | "readOnly" | "dirtyState" | "interaction";
type EditorConformanceIssue = {
    capability: EditorConformanceCapability;
    message: string;
    path?: string;
};
type EditorConformanceResult = {
    ok: boolean;
    issues: readonly EditorConformanceIssue[];
};
type EditorConformanceHistoryAdapter<TDocument, TAction, THistory, TSelection = never> = {
    create: (document: TDocument) => THistory;
    apply: (history: THistory, action: TAction) => THistory;
    undo: (history: THistory) => THistory;
    redo: (history: THistory) => THistory;
    getDocument: (history: THistory) => TDocument;
    getSelection?: (history: THistory) => TSelection;
    selectionFingerprint?: (selection: TSelection) => string;
};

/**
 * Executes the consumer's registered commands while the editor is read-only. Every suite action
 * must leave the document semantically and physically unchanged.
 */
type EditorConformanceReadOnlyAdapter<TDocument, TAction> = {
    execute: (document: TDocument, action: TAction) => TDocument;
};
/**
 * The consumer's dirty/saved state. Dirty may change only through a semantic document edit:
 * a suite action that leaves the document semantically unchanged must keep the flag, an edit
 * must set it, and `markSaved` must clear it.
 */
type EditorConformanceDirtyStateAdapter<TDocument, TAction, TState> = {
    create: (document: TDocument) => TState;
    apply: (state: TState, action: TAction) => TState;
    markSaved: (state: TState) => TState;
    isDirty: (state: TState) => boolean;
    getDocument: (state: TState) => TDocument;
};
/** A drag, resize or other interaction that starts and is cancelled on top of a history. */
type EditorConformanceCancelledInteractionCase<THistory> = {
    cancel: (history: THistory) => THistory;
    name?: string;
};
type EditorConformanceInteractionAdapter<THistory> = {
    cancelled: readonly EditorConformanceCancelledInteractionCase<THistory>[];
};

type EditorConformanceRoundtripCase<TDocument> = {
    document: TDocument;
    name?: string;
};
type EditorConformanceRoundtripAdapter<TDocument, TSerialized> = {
    serialize: (document: TDocument) => TSerialized;
    parse: (serialized: TSerialized) => TDocument;
    cases?: readonly EditorConformanceRoundtripCase<TDocument>[];
};
type EditorConformanceNormalizationAdapter<TDocument> = {
    normalize: (document: TDocument) => TDocument;
};
type EditorConformanceMigrationCase<TDocument, TSerialized> = {
    input: TSerialized;
    expectedDocument: TDocument;
    name?: string;
};
type EditorConformanceMigrationAdapter<TDocument, TSerialized> = {
    cases: readonly EditorConformanceMigrationCase<TDocument, TSerialized>[];
    migrate: (input: TSerialized) => TSerialized;
    parse: (serialized: TSerialized) => TDocument;
};
type EditorConformanceImportDiagnostic = {
    message: string;
    path?: string;
};
type EditorConformanceInvalidImportCase<TInput> = {
    input: TInput;
    name?: string;
};
type EditorConformanceInvalidImportResult<TDocument> = {
    document: TDocument;
    diagnostics: readonly EditorConformanceImportDiagnostic[];
};
type EditorConformanceInvalidImportAdapter<TDocument, TInput> = {
    cases: readonly EditorConformanceInvalidImportCase<TInput>[];
    attempt: (document: TDocument, input: TInput) => EditorConformanceInvalidImportResult<TDocument>;
};
type EditorConformanceSuite<TDocument, TAction, THistory = never, TSerialized = never, TPersisted = never, TSelection = never, TImportInput = never, TDirtyState = never> = {
    createDocument: () => TDocument;
    actions: readonly TAction[];
    apply: (document: TDocument, action: TAction) => TDocument;
    normalization?: EditorConformanceNormalizationAdapter<TDocument>;
    history?: EditorConformanceHistoryAdapter<TDocument, TAction, THistory, TSelection>;
    serialization?: EditorConformanceRoundtripAdapter<TDocument, TSerialized>;
    migration?: EditorConformanceMigrationAdapter<TDocument, TSerialized>;
    persistence?: EditorConformanceRoundtripAdapter<TDocument, TPersisted>;
    invalidImports?: EditorConformanceInvalidImportAdapter<TDocument, TImportInput>;
    readOnly?: EditorConformanceReadOnlyAdapter<TDocument, TAction>;
    dirtyState?: EditorConformanceDirtyStateAdapter<TDocument, TAction, TDirtyState>;
    /** Requires `history`: cancelled interactions must not enter it. */
    interactions?: EditorConformanceInteractionAdapter<THistory>;
    equals?: (left: TDocument, right: TDocument) => boolean;
};
declare class EditorConformanceError extends Error {
    readonly issues: readonly EditorConformanceIssue[];
    constructor(issues: readonly EditorConformanceIssue[]);
}
declare function checkEditorConformanceSuite<TDocument, TAction, THistory = never, TSerialized = never, TPersisted = never, TSelection = never, TImportInput = never, TDirtyState = never>(suite: EditorConformanceSuite<TDocument, TAction, THistory, TSerialized, TPersisted, TSelection, TImportInput, TDirtyState>): EditorConformanceResult;
declare function assertEditorConformanceSuite<TDocument, TAction, THistory = never, TSerialized = never, TPersisted = never, TSelection = never, TImportInput = never, TDirtyState = never>(suite: EditorConformanceSuite<TDocument, TAction, THistory, TSerialized, TPersisted, TSelection, TImportInput, TDirtyState>): void;

export { type EditorConformanceCancelledInteractionCase, type EditorConformanceCapability, type EditorConformanceDirtyStateAdapter, EditorConformanceError, type EditorConformanceHistoryAdapter, type EditorConformanceImportDiagnostic, type EditorConformanceInteractionAdapter, type EditorConformanceInvalidImportAdapter, type EditorConformanceInvalidImportCase, type EditorConformanceInvalidImportResult, type EditorConformanceIssue, type EditorConformanceMigrationAdapter, type EditorConformanceMigrationCase, type EditorConformanceNormalizationAdapter, type EditorConformanceReadOnlyAdapter, type EditorConformanceResult, type EditorConformanceRoundtripAdapter, type EditorConformanceRoundtripCase, type EditorConformanceSuite, assertEditorConformanceSuite, checkEditorConformanceSuite };
