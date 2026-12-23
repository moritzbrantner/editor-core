export const defaultEditorHistoryLimit = 100;

/** The selection when an edit was made (undo restores it) and right after it (redo restores it). */
export type EditorSnapshotHistorySelection<TSelection> = {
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
export type EditorSnapshotHistory<TDocument, TSelection = unknown> = {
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
export type EditorSnapshotHistoryInput<TDocument, TSelection = unknown> = Omit<
  EditorSnapshotHistory<TDocument, TSelection>,
  "canUndo" | "canRedo"
> & {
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
export type EditorSnapshotHistoryOptions<TDocument> = {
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
export type EditorSnapshotHistoryCommitOptions<
  TDocument,
  TSelection = unknown,
> = EditorSnapshotHistoryOptions<TDocument> & {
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

export function createEditorSnapshotHistory<TDocument, TSelection = unknown>(
  document: TDocument,
  options: EditorSnapshotHistoryOptions<TDocument> = {},
): EditorSnapshotHistory<TDocument, TSelection> {
  return withSnapshotFlags({
    past: [],
    present: normalizeSnapshotDocument(document, options),
    future: [],
  });
}

export function commitEditorSnapshotHistory<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  document: TDocument,
  options: EditorSnapshotHistoryCommitOptions<TDocument, TSelection> = {},
): EditorSnapshotHistory<TDocument, TSelection> {
  const nextDocument = normalizeSnapshotDocument(document, options);
  const equals = options.equals ?? Object.is;
  const { gestureStart } = history;
  const inGesture = gestureStart !== undefined;

  if (options.transient) {
    if (equals(history.present, nextDocument)) {
      return withSnapshotFlags(history);
    }

    return withSnapshotFlags({
      ...history,
      present: nextDocument,
      gestureStart: inGesture ? gestureStart : history.present,
    });
  }

  const start = inGesture ? gestureStart : history.present;
  const unchanged = equals(start, nextDocument);
  const viewOnly =
    !unchanged &&
    options.withView !== undefined &&
    equals(options.withView(start, nextDocument), nextDocument);

  if (unchanged || viewOnly) {
    // A gesture that ends where it began is no entry, and neither is a change of view state.
    const present = unchanged ? start : nextDocument;
    if (!inGesture && present === history.present) {
      return withSnapshotFlags(history);
    }
    const { gestureStart: _ended, ...settled } = history;
    return withSnapshotFlags({ ...settled, present });
  }

  // The entry runs from the gesture's start, so that is the snapshot pushed onto `past`.
  const limit = normalizeHistoryLimit(options.limit);
  const past = appendBoundedHistoryEntry(history.past, start, limit);
  const entry = getSelectionEntry(options);

  return withSnapshotFlags({
    past,
    present: nextDocument,
    future: [],
    ...(entry !== null || hasSelections(history)
      ? {
          pastSelections: takeLast([...getPastSelections(history), entry], past.length),
          futureSelections: [],
        }
      : {}),
    ...(entry !== null ? { selection: entry.after } : {}),
  });
}

/**
 * Replaces the selection recorded after the latest entry, for editors that learn the selection an
 * edit produced only after committing its document. Never adds an entry.
 */
export function recordEditorSnapshotHistorySelectionAfter<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  selection: TSelection,
): EditorSnapshotHistory<TDocument, TSelection> {
  if (history.past.length === 0) {
    return withSnapshotFlags(history);
  }

  const pastSelections = getPastSelections(history);
  const latest = pastSelections.at(-1);
  return withSnapshotFlags({
    ...history,
    pastSelections: [
      ...pastSelections.slice(0, -1),
      { before: latest ? latest.before : selection, after: selection },
    ],
    futureSelections: getFutureSelections(history),
    selection,
  });
}

/**
 * Restores the previous entry. A gesture in progress is dropped first: its transient frames never
 * reach the redo stack. With `withView`, the current view is kept.
 */
export function undoEditorSnapshotHistory<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  options: EditorSnapshotHistoryOptions<TDocument> = {},
): EditorSnapshotHistory<TDocument, TSelection> {
  if (history.past.length === 0) {
    return withSnapshotFlags(history);
  }

  const previous = history.past[history.past.length - 1] as TDocument;
  const settled = history.gestureStart !== undefined ? history.gestureStart : history.present;
  const tracked = hasSelections(history);
  const pastSelections = getPastSelections(history);
  const entry = pastSelections.at(-1) ?? null;

  return withSnapshotFlags({
    past: history.past.slice(0, -1),
    present: withCurrentView(previous, history.present, options),
    future: [settled, ...history.future],
    ...(tracked
      ? {
          pastSelections: pastSelections.slice(0, -1),
          futureSelections: [entry, ...getFutureSelections(history)],
        }
      : {}),
    ...(entry !== null ? { selection: entry.before } : {}),
  });
}

/**
 * Restores the next entry. A gesture in progress is dropped first. With `withView`, the current
 * view is kept.
 */
export function redoEditorSnapshotHistory<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  options: EditorSnapshotHistoryOptions<TDocument> = {},
): EditorSnapshotHistory<TDocument, TSelection> {
  if (history.future.length === 0) {
    return withSnapshotFlags(history);
  }

  const next = history.future[0] as TDocument;
  const settled = history.gestureStart !== undefined ? history.gestureStart : history.present;
  const tracked = hasSelections(history);
  const futureSelections = getFutureSelections(history);
  const entry = futureSelections[0] ?? null;

  return withSnapshotFlags({
    past: [...history.past, settled],
    present: withCurrentView(next, history.present, options),
    future: history.future.slice(1),
    ...(tracked
      ? {
          pastSelections: [...getPastSelections(history), entry],
          futureSelections: futureSelections.slice(1),
        }
      : {}),
    ...(entry !== null ? { selection: entry.after } : {}),
  });
}

export function resetEditorSnapshotHistory<TDocument, TSelection = unknown>(
  document: TDocument,
  options: EditorSnapshotHistoryOptions<TDocument> = {},
): EditorSnapshotHistory<TDocument, TSelection> {
  return createEditorSnapshotHistory(document, options);
}

export function canUndoEditorHistory<TDocument>(
  history: EditorSnapshotHistoryInput<TDocument, unknown>,
): boolean {
  return history.past.length > 0;
}

export function canRedoEditorHistory<TDocument>(
  history: EditorSnapshotHistoryInput<TDocument, unknown>,
): boolean {
  return history.future.length > 0;
}

export type EditorTransaction<TDocument, TSelection = unknown> = {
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
export type EditorTransactionHistory<TDocument, TSelection = unknown> = {
  readonly undoStack: readonly EditorTransaction<TDocument, TSelection>[];
  readonly redoStack: readonly EditorTransaction<TDocument, TSelection>[];
};

export type EditorTransactionHistoryResult<TDocument, TSelection = unknown> = {
  readonly history: EditorTransactionHistory<TDocument, TSelection>;
  readonly document?: TDocument;
  readonly selection?: TSelection;
  readonly transaction?: EditorTransaction<TDocument, TSelection>;
};

export function createEditorTransactionHistory<
  TDocument,
  TSelection = unknown,
>(): EditorTransactionHistory<TDocument, TSelection> {
  return {
    undoStack: [],
    redoStack: [],
  };
}

export function pushEditorTransactionHistory<TDocument, TSelection = unknown>(
  history: EditorTransactionHistory<TDocument, TSelection>,
  transaction: EditorTransaction<TDocument, TSelection>,
  options: { limit?: number } = {},
): EditorTransactionHistory<TDocument, TSelection> {
  const limit = normalizeHistoryLimit(options.limit);
  const undoStack = appendBoundedHistoryEntry(history.undoStack, transaction, limit);

  return {
    undoStack,
    redoStack: [],
  };
}

export function undoEditorTransactionHistory<TDocument, TSelection = unknown>(
  history: EditorTransactionHistory<TDocument, TSelection>,
  fallbackSelection?: TSelection,
): EditorTransactionHistoryResult<TDocument, TSelection> {
  const transaction = history.undoStack.at(-1);
  if (!transaction) {
    return { history };
  }

  return {
    document: transaction.before,
    history: {
      undoStack: history.undoStack.slice(0, -1),
      redoStack: [...history.redoStack, transaction],
    },
    // `null` is a recorded empty selection, so only a missing one falls back.
    selection:
      transaction.selectionBefore === undefined ? fallbackSelection : transaction.selectionBefore,
    transaction,
  };
}

export function redoEditorTransactionHistory<TDocument, TSelection = unknown>(
  history: EditorTransactionHistory<TDocument, TSelection>,
  fallbackSelection?: TSelection,
): EditorTransactionHistoryResult<TDocument, TSelection> {
  const transaction = history.redoStack.at(-1);
  if (!transaction) {
    return { history };
  }

  return {
    document: transaction.after,
    history: {
      undoStack: [...history.undoStack, transaction],
      redoStack: history.redoStack.slice(0, -1),
    },
    selection:
      transaction.selectionAfter === undefined ? fallbackSelection : transaction.selectionAfter,
    transaction,
  };
}

function appendBoundedHistoryEntry<T>(items: readonly T[], item: T, limit: number): T[] {
  if (limit === 0) {
    return [];
  }

  const start = Math.max(0, items.length - limit + 1);
  const nextItems = items.slice(start);
  nextItems.push(item);
  return nextItems;
}

function normalizeSnapshotDocument<TDocument>(
  document: TDocument,
  options: EditorSnapshotHistoryOptions<TDocument>,
) {
  return options.normalize ? options.normalize(document) : document;
}

function normalizeHistoryLimit(limit: number | undefined) {
  return Math.max(0, Math.trunc(limit ?? defaultEditorHistoryLimit));
}

function withCurrentView<TDocument>(
  document: TDocument,
  current: TDocument,
  options: EditorSnapshotHistoryOptions<TDocument>,
): TDocument {
  return options.withView ? options.withView(document, current) : document;
}

function getSelectionEntry<TSelection>(options: {
  selectionBefore?: TSelection;
  selectionAfter?: TSelection;
}): EditorSnapshotHistorySelection<TSelection> | null {
  const { selectionBefore, selectionAfter } = options;
  if (selectionBefore === undefined && selectionAfter === undefined) {
    return null;
  }

  const before = (selectionBefore === undefined ? selectionAfter : selectionBefore) as TSelection;
  const after = (selectionAfter === undefined ? selectionBefore : selectionAfter) as TSelection;
  return { before, after };
}

function hasSelections(history: {
  readonly pastSelections?: unknown;
  readonly futureSelections?: unknown;
}): boolean {
  return history.pastSelections !== undefined || history.futureSelections !== undefined;
}

/** `pastSelections` aligned with `past`; a history without recorded selections pads the oldest. */
function getPastSelections<TDocument, TSelection>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
): (EditorSnapshotHistorySelection<TSelection> | null)[] {
  const recorded = takeLast(history.pastSelections ?? [], history.past.length);
  return [
    ...Array.from({ length: history.past.length - recorded.length }, () => null),
    ...recorded,
  ];
}

/** `futureSelections` aligned with `future`; a history without recorded selections pads the newest. */
function getFutureSelections<TDocument, TSelection>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
): (EditorSnapshotHistorySelection<TSelection> | null)[] {
  const recorded = (history.futureSelections ?? []).slice(0, history.future.length);
  return [
    ...recorded,
    ...Array.from({ length: history.future.length - recorded.length }, () => null),
  ];
}

function takeLast<T>(items: readonly T[], count: number): T[] {
  return count === 0 ? [] : items.slice(-count);
}

/**
 * `history` with `canUndo` and `canRedo` matching its stacks; returned as is when they already
 * match, so an unchanged history keeps its identity.
 */
function withSnapshotFlags<TDocument, TSelection>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
): EditorSnapshotHistory<TDocument, TSelection> {
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  return history.canUndo === canUndo && history.canRedo === canRedo
    ? (history as EditorSnapshotHistory<TDocument, TSelection>)
    : { ...history, canUndo, canRedo };
}
