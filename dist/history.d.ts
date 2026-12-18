declare const defaultEditorHistoryLimit = 100;
type EditorSnapshotHistory<TDocument> = {
    readonly past: readonly TDocument[];
    readonly present: TDocument;
    readonly future: readonly TDocument[];
    readonly canUndo: boolean;
    readonly canRedo: boolean;
};
/**
 * Options for whole-document snapshot history.
 *
 * Use `normalize` to canonicalize documents before storage, `equals` to skip equivalent commits,
 * and `limit` to bound the number of undo snapshots retained.
 */
type EditorSnapshotHistoryOptions<TDocument> = {
    limit?: number;
    normalize?: (document: TDocument) => TDocument;
    equals?: (left: TDocument, right: TDocument) => boolean;
};
declare function createEditorSnapshotHistory<TDocument>(document: TDocument, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument>;
declare function commitEditorSnapshotHistory<TDocument>(history: EditorSnapshotHistory<TDocument>, document: TDocument, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument>;
declare function undoEditorSnapshotHistory<TDocument>(history: EditorSnapshotHistory<TDocument>): EditorSnapshotHistory<TDocument>;
declare function redoEditorSnapshotHistory<TDocument>(history: EditorSnapshotHistory<TDocument>): EditorSnapshotHistory<TDocument>;
declare function resetEditorSnapshotHistory<TDocument>(document: TDocument, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument>;
declare function canUndoEditorHistory<TDocument>(history: EditorSnapshotHistory<TDocument>): boolean;
declare function canRedoEditorHistory<TDocument>(history: EditorSnapshotHistory<TDocument>): boolean;
type EditorTransaction<TDocument, TSelection = unknown> = {
    readonly id: string;
    readonly label?: string;
    readonly mergeKey?: string;
    readonly before: TDocument;
    readonly after: TDocument;
    readonly selectionBefore?: TSelection;
    readonly selectionAfter?: TSelection;
};
/**
 * Undo/redo stacks for semantic editor transactions.
 *
 * Transaction history is useful when each operation has explicit before/after document state,
 * optional selection restoration, and an id or label that can be exposed in UI.
 */
type EditorTransactionHistory<TDocument, TSelection = unknown> = {
    readonly undoStack: readonly EditorTransaction<TDocument, TSelection>[];
    readonly redoStack: readonly EditorTransaction<TDocument, TSelection>[];
};
type EditorTransactionHistoryResult<TDocument, TSelection = unknown> = {
    readonly history: EditorTransactionHistory<TDocument, TSelection>;
    readonly document?: TDocument;
    readonly selection?: TSelection;
    readonly transaction?: EditorTransaction<TDocument, TSelection>;
};
declare function createEditorTransactionHistory<TDocument, TSelection = unknown>(): EditorTransactionHistory<TDocument, TSelection>;
declare function pushEditorTransactionHistory<TDocument, TSelection = unknown>(history: EditorTransactionHistory<TDocument, TSelection>, transaction: EditorTransaction<TDocument, TSelection>, options?: {
    limit?: number;
}): EditorTransactionHistory<TDocument, TSelection>;
declare function undoEditorTransactionHistory<TDocument, TSelection = unknown>(history: EditorTransactionHistory<TDocument, TSelection>, fallbackSelection?: TSelection): EditorTransactionHistoryResult<TDocument, TSelection>;
declare function redoEditorTransactionHistory<TDocument, TSelection = unknown>(history: EditorTransactionHistory<TDocument, TSelection>, fallbackSelection?: TSelection): EditorTransactionHistoryResult<TDocument, TSelection>;

export { type EditorSnapshotHistory, type EditorSnapshotHistoryOptions, type EditorTransaction, type EditorTransactionHistory, type EditorTransactionHistoryResult, canRedoEditorHistory, canUndoEditorHistory, commitEditorSnapshotHistory, createEditorSnapshotHistory, createEditorTransactionHistory, defaultEditorHistoryLimit, pushEditorTransactionHistory, redoEditorSnapshotHistory, redoEditorTransactionHistory, resetEditorSnapshotHistory, undoEditorSnapshotHistory, undoEditorTransactionHistory };
