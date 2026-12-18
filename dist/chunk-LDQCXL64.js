// src/history.ts
var defaultEditorHistoryLimit = 100;
function createEditorSnapshotHistory(document, options = {}) {
  return withSnapshotFlags({
    past: [],
    present: normalizeSnapshotDocument(document, options),
    future: []
  });
}
function commitEditorSnapshotHistory(history, document, options = {}) {
  const nextDocument = normalizeSnapshotDocument(document, options);
  const equals = options.equals ?? Object.is;
  if (equals(history.present, nextDocument)) {
    return withSnapshotFlags(history);
  }
  const limit = normalizeHistoryLimit(options.limit);
  const past = appendBoundedHistoryEntry(history.past, history.present, limit);
  return withSnapshotFlags({
    past,
    present: nextDocument,
    future: []
  });
}
function undoEditorSnapshotHistory(history) {
  const previous = history.past.at(-1);
  if (previous === void 0) {
    return withSnapshotFlags(history);
  }
  return withSnapshotFlags({
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future]
  });
}
function redoEditorSnapshotHistory(history) {
  const next = history.future.at(0);
  if (next === void 0) {
    return withSnapshotFlags(history);
  }
  return withSnapshotFlags({
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1)
  });
}
function resetEditorSnapshotHistory(document, options = {}) {
  return createEditorSnapshotHistory(document, options);
}
function canUndoEditorHistory(history) {
  return history.past.length > 0;
}
function canRedoEditorHistory(history) {
  return history.future.length > 0;
}
function createEditorTransactionHistory() {
  return {
    undoStack: [],
    redoStack: []
  };
}
function pushEditorTransactionHistory(history, transaction, options = {}) {
  const limit = normalizeHistoryLimit(options.limit);
  const undoStack = appendBoundedHistoryEntry(history.undoStack, transaction, limit);
  return {
    undoStack,
    redoStack: []
  };
}
function undoEditorTransactionHistory(history, fallbackSelection) {
  const transaction = history.undoStack.at(-1);
  if (!transaction) {
    return { history };
  }
  return {
    document: transaction.before,
    history: {
      undoStack: history.undoStack.slice(0, -1),
      redoStack: [...history.redoStack, transaction]
    },
    selection: transaction.selectionBefore ?? fallbackSelection,
    transaction
  };
}
function redoEditorTransactionHistory(history, fallbackSelection) {
  const transaction = history.redoStack.at(-1);
  if (!transaction) {
    return { history };
  }
  return {
    document: transaction.after,
    history: {
      undoStack: [...history.undoStack, transaction],
      redoStack: history.redoStack.slice(0, -1)
    },
    selection: transaction.selectionAfter ?? fallbackSelection,
    transaction
  };
}
function appendBoundedHistoryEntry(items, item, limit) {
  if (limit === 0) {
    return [];
  }
  const start = Math.max(0, items.length - limit + 1);
  const nextItems = items.slice(start);
  nextItems.push(item);
  return nextItems;
}
function normalizeSnapshotDocument(document, options) {
  return options.normalize ? options.normalize(document) : document;
}
function normalizeHistoryLimit(limit) {
  return Math.max(0, Math.trunc(limit ?? defaultEditorHistoryLimit));
}
function withSnapshotFlags(history) {
  return {
    ...history,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0
  };
}

export {
  defaultEditorHistoryLimit,
  createEditorSnapshotHistory,
  commitEditorSnapshotHistory,
  undoEditorSnapshotHistory,
  redoEditorSnapshotHistory,
  resetEditorSnapshotHistory,
  canUndoEditorHistory,
  canRedoEditorHistory,
  createEditorTransactionHistory,
  pushEditorTransactionHistory,
  undoEditorTransactionHistory,
  redoEditorTransactionHistory
};
