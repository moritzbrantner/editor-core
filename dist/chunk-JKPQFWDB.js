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
  const { gestureStart } = history;
  const inGesture = gestureStart !== void 0;
  if (options.transient) {
    if (equals(history.present, nextDocument)) {
      return withSnapshotFlags(history);
    }
    return withSnapshotFlags({
      ...history,
      present: nextDocument,
      gestureStart: inGesture ? gestureStart : history.present
    });
  }
  const start = inGesture ? gestureStart : history.present;
  const unchanged = equals(start, nextDocument);
  const viewOnly = !unchanged && options.withView !== void 0 && equals(options.withView(start, nextDocument), nextDocument);
  if (unchanged || viewOnly) {
    const present = unchanged ? start : nextDocument;
    if (!inGesture && present === history.present) {
      return withSnapshotFlags(history);
    }
    const { gestureStart: _ended, ...settled } = history;
    return withSnapshotFlags({ ...settled, present });
  }
  const limit = normalizeHistoryLimit(options.limit);
  const past = appendBoundedHistoryEntry(history.past, start, limit);
  const entry = getSelectionEntry(options);
  return withSnapshotFlags({
    past,
    present: nextDocument,
    future: [],
    ...entry !== null || hasSelections(history) ? {
      pastSelections: takeLast([...getPastSelections(history), entry], past.length),
      futureSelections: []
    } : {},
    ...entry !== null ? { selection: entry.after } : {}
  });
}
function recordEditorSnapshotHistorySelectionAfter(history, selection) {
  if (history.past.length === 0) {
    return withSnapshotFlags(history);
  }
  const pastSelections = getPastSelections(history);
  const latest = pastSelections.at(-1);
  return withSnapshotFlags({
    ...history,
    pastSelections: [
      ...pastSelections.slice(0, -1),
      { before: latest ? latest.before : selection, after: selection }
    ],
    futureSelections: getFutureSelections(history),
    selection
  });
}
function undoEditorSnapshotHistory(history, options = {}) {
  if (history.past.length === 0) {
    return withSnapshotFlags(history);
  }
  const previous = history.past[history.past.length - 1];
  const settled = history.gestureStart !== void 0 ? history.gestureStart : history.present;
  const tracked = hasSelections(history);
  const pastSelections = getPastSelections(history);
  const entry = pastSelections.at(-1) ?? null;
  return withSnapshotFlags({
    past: history.past.slice(0, -1),
    present: withCurrentView(previous, history.present, options),
    future: [settled, ...history.future],
    ...tracked ? {
      pastSelections: pastSelections.slice(0, -1),
      futureSelections: [entry, ...getFutureSelections(history)]
    } : {},
    ...entry !== null ? { selection: entry.before } : {}
  });
}
function redoEditorSnapshotHistory(history, options = {}) {
  if (history.future.length === 0) {
    return withSnapshotFlags(history);
  }
  const next = history.future[0];
  const settled = history.gestureStart !== void 0 ? history.gestureStart : history.present;
  const tracked = hasSelections(history);
  const futureSelections = getFutureSelections(history);
  const entry = futureSelections[0] ?? null;
  return withSnapshotFlags({
    past: [...history.past, settled],
    present: withCurrentView(next, history.present, options),
    future: history.future.slice(1),
    ...tracked ? {
      pastSelections: [...getPastSelections(history), entry],
      futureSelections: futureSelections.slice(1)
    } : {},
    ...entry !== null ? { selection: entry.after } : {}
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
    // `null` is a recorded empty selection, so only a missing one falls back.
    selection: transaction.selectionBefore === void 0 ? fallbackSelection : transaction.selectionBefore,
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
    selection: transaction.selectionAfter === void 0 ? fallbackSelection : transaction.selectionAfter,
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
function withCurrentView(document, current, options) {
  return options.withView ? options.withView(document, current) : document;
}
function getSelectionEntry(options) {
  const { selectionBefore, selectionAfter } = options;
  if (selectionBefore === void 0 && selectionAfter === void 0) {
    return null;
  }
  const before = selectionBefore === void 0 ? selectionAfter : selectionBefore;
  const after = selectionAfter === void 0 ? selectionBefore : selectionAfter;
  return { before, after };
}
function hasSelections(history) {
  return history.pastSelections !== void 0 || history.futureSelections !== void 0;
}
function getPastSelections(history) {
  const recorded = takeLast(history.pastSelections ?? [], history.past.length);
  return [
    ...Array.from({ length: history.past.length - recorded.length }, () => null),
    ...recorded
  ];
}
function getFutureSelections(history) {
  const recorded = (history.futureSelections ?? []).slice(0, history.future.length);
  return [
    ...recorded,
    ...Array.from({ length: history.future.length - recorded.length }, () => null)
  ];
}
function takeLast(items, count) {
  return count === 0 ? [] : items.slice(-count);
}
function withSnapshotFlags(history) {
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  return history.canUndo === canUndo && history.canRedo === canRedo ? history : { ...history, canUndo, canRedo };
}

export {
  defaultEditorHistoryLimit,
  createEditorSnapshotHistory,
  commitEditorSnapshotHistory,
  recordEditorSnapshotHistorySelectionAfter,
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
