declare const defaultEditorHistoryLimit = 100;
/** The selection when an edit was made (undo restores it) and right after it (redo restores it). */
type EditorSnapshotHistorySelection<TSelection> = {
    readonly before: TSelection;
    readonly after: TSelection;
};
/**
 * Whole-document undo/redo stacks.
 *
 * The optional fields are plain JSON-safe data and appear only when a caller uses the matching
 * commit options: selections per entry (`selectionBefore` / `selectionAfter`) and a gesture in
 * progress (`transient`).
 */
type EditorSnapshotHistory<TDocument, TSelection = unknown> = {
    readonly past: readonly TDocument[];
    readonly present: TDocument;
    readonly future: readonly TDocument[];
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    /**
     * The selection around each undoable entry, aligned with `past`: entry `i` belongs to the edit
     * that replaced `past[i]`. `null` (or a missing leading entry) records no selection.
     */
    readonly pastSelections?: readonly (EditorSnapshotHistorySelection<TSelection> | null)[];
    /** The selection around each redoable entry, aligned with `future`. */
    readonly futureSelections?: readonly (EditorSnapshotHistorySelection<TSelection> | null)[];
    /**
     * The selection that goes with `present`: the entry's `after` once committed or redone, the
     * undone entry's `before` once undone. Absent when the latest step recorded none; editors then
     * keep their current selection. Stored as given: editors prune ids to the document they show.
     */
    readonly selection?: TSelection;
    /**
     * While `present` shows transient frames of a gesture in progress, such as a drag: the document
     * before its first frame. The next commit without `transient` ends the gesture.
     */
    readonly gestureStart?: TDocument;
};
/**
 * A history as the snapshot history functions accept it. `canUndo` and `canRedo` are derived from
 * `past` and `future`, so a history stored without them is still accepted; every returned history
 * carries them.
 */
type EditorSnapshotHistoryInput<TDocument, TSelection = unknown> = Omit<EditorSnapshotHistory<TDocument, TSelection>, "canUndo" | "canRedo"> & {
    readonly canUndo?: boolean;
    readonly canRedo?: boolean;
};
/**
 * Options for whole-document snapshot history.
 *
 * Use `normalize` to canonicalize documents before storage, `equals` to skip equivalent commits,
 * and `limit` to bound the number of undo snapshots retained. Use `withView` when the document
 * carries view state, such as a viewport, that must never become an undo step.
 */
type EditorSnapshotHistoryOptions<TDocument> = {
    limit?: number;
    normalize?: (document: TDocument) => TDocument;
    equals?: (left: TDocument, right: TDocument) => boolean;
    /**
     * Returns `document` carrying the view state of `viewSource` (for example its viewport), and
     * should return `document` itself when the views already match. With it, a commit that changes
     * only view state updates `present` without adding an entry, and undo and redo keep the current
     * view instead of restoring the view stored with the entry. Pair it with a structural `equals`
     * (such as `createStableEditorJsonEquals`), since it usually returns a new object.
     */
    withView?: (document: TDocument, viewSource: TDocument) => TDocument;
};
/** Options for one snapshot history commit. */
type EditorSnapshotHistoryCommitOptions<TDocument, TSelection = unknown> = EditorSnapshotHistoryOptions<TDocument> & {
    /**
     * The selection before the edit, restored by undo. Defaults to `selectionAfter`. A selection
     * change alone never adds an entry.
     */
    selectionBefore?: TSelection;
    /** The selection after the edit, restored by redo. Defaults to `selectionBefore`. */
    selectionAfter?: TSelection;
    /**
     * Shows the document as a transient frame of a gesture in progress without adding an entry.
     * The next commit without `transient` ends the gesture as one entry from the document before
     * its first frame, or as none when the gesture ends where it began. Redo stays available until
     * the gesture ends with an entry.
     */
    transient?: boolean;
};
declare function createEditorSnapshotHistory<TDocument, TSelection = unknown>(document: TDocument, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument, TSelection>;
declare function commitEditorSnapshotHistory<TDocument, TSelection = unknown>(history: EditorSnapshotHistoryInput<TDocument, TSelection>, document: TDocument, options?: EditorSnapshotHistoryCommitOptions<TDocument, TSelection>): EditorSnapshotHistory<TDocument, TSelection>;
/**
 * Replaces the selection recorded after the latest entry, for editors that learn the selection an
 * edit produced only after committing its document. Never adds an entry.
 */
declare function recordEditorSnapshotHistorySelectionAfter<TDocument, TSelection = unknown>(history: EditorSnapshotHistoryInput<TDocument, TSelection>, selection: TSelection): EditorSnapshotHistory<TDocument, TSelection>;
/**
 * Restores the previous entry. A gesture in progress is dropped first: its transient frames never
 * reach the redo stack. With `withView`, the current view is kept.
 */
declare function undoEditorSnapshotHistory<TDocument, TSelection = unknown>(history: EditorSnapshotHistoryInput<TDocument, TSelection>, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument, TSelection>;
/**
 * Restores the next entry. A gesture in progress is dropped first. With `withView`, the current
 * view is kept.
 */
declare function redoEditorSnapshotHistory<TDocument, TSelection = unknown>(history: EditorSnapshotHistoryInput<TDocument, TSelection>, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument, TSelection>;
declare function resetEditorSnapshotHistory<TDocument, TSelection = unknown>(document: TDocument, options?: EditorSnapshotHistoryOptions<TDocument>): EditorSnapshotHistory<TDocument, TSelection>;
declare function canUndoEditorHistory<TDocument>(history: EditorSnapshotHistoryInput<TDocument, unknown>): boolean;
declare function canRedoEditorHistory<TDocument>(history: EditorSnapshotHistoryInput<TDocument, unknown>): boolean;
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

export { type EditorSnapshotHistory, type EditorSnapshotHistoryCommitOptions, type EditorSnapshotHistoryInput, type EditorSnapshotHistoryOptions, type EditorSnapshotHistorySelection, type EditorTransaction, type EditorTransactionHistory, type EditorTransactionHistoryResult, canRedoEditorHistory, canUndoEditorHistory, commitEditorSnapshotHistory, createEditorSnapshotHistory, createEditorTransactionHistory, defaultEditorHistoryLimit, pushEditorTransactionHistory, recordEditorSnapshotHistorySelectionAfter, redoEditorSnapshotHistory, redoEditorTransactionHistory, resetEditorSnapshotHistory, undoEditorSnapshotHistory, undoEditorTransactionHistory };
