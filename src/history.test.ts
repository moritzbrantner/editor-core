import { describe, expect, test } from "vitest";
import {
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  createEditorTransactionHistory,
  pushEditorTransactionHistory,
  recordEditorSnapshotHistorySelectionAfter,
  redoEditorSnapshotHistory,
  redoEditorTransactionHistory,
  resetEditorSnapshotHistory,
  undoEditorSnapshotHistory,
  undoEditorTransactionHistory,
} from "./history.js";
import { createStableEditorJsonEquals } from "./json.js";

describe("snapshot history", () => {
  test("commits, skips equal documents, undoes, redoes, resets, and exposes flags", () => {
    const normalize = (document: { value: number }) => ({ value: document.value });
    let history = createEditorSnapshotHistory({ value: 1 }, { normalize });

    history = commitEditorSnapshotHistory(history, { value: 1 }, { normalize, equals: deepEqual });
    expect(history.past).toHaveLength(0);

    history = commitEditorSnapshotHistory(history, { value: 2 }, { normalize, equals: deepEqual });
    history = commitEditorSnapshotHistory(history, { value: 3 }, { normalize, equals: deepEqual });
    expect(history.canUndo).toBe(true);
    expect(canUndoEditorHistory(history)).toBe(true);

    history = undoEditorSnapshotHistory(history);
    expect(history.present.value).toBe(2);
    expect(history.canRedo).toBe(true);
    expect(canRedoEditorHistory(history)).toBe(true);

    history = redoEditorSnapshotHistory(history);
    expect(history.present.value).toBe(3);

    history = resetEditorSnapshotHistory({ value: 4 }, { normalize });
    expect(history).toMatchObject({ canRedo: false, canUndo: false, present: { value: 4 } });
  });

  test("honors bounded history and limit zero", () => {
    let history = createEditorSnapshotHistory(1);
    history = commitEditorSnapshotHistory(history, 2, { limit: 1 });
    history = commitEditorSnapshotHistory(history, 3, { limit: 1 });
    expect(history.past).toEqual([2]);

    history = createEditorSnapshotHistory(1);
    history = commitEditorSnapshotHistory(history, 2, { limit: 0 });
    expect(history.past).toEqual([]);
    expect(history.canUndo).toBe(false);
  });
});

type Board = { items: string[]; viewport?: { x: number; zoom: number } };
type BoardSelection = { ids: string[] };

const boardEquals = createStableEditorJsonEquals<Board>();
const select = (...ids: string[]): BoardSelection => ({ ids });
const board = (...items: string[]): Board => ({ items });
const panned = (document: Board, x: number, zoom = 1): Board => ({
  ...document,
  viewport: { x, zoom },
});
const withViewport = (document: Board, viewSource: Board): Board =>
  document.viewport === viewSource.viewport
    ? document
    : { ...document, viewport: viewSource.viewport };
const viewOptions = { equals: boardEquals, withView: withViewport };

describe("snapshot history selection per entry", () => {
  test("undo restores the selection before each edit and redo the selection after it", () => {
    let history = createEditorSnapshotHistory<Board, BoardSelection>(board("a"));
    expect(history.selection).toBeUndefined();

    history = commitEditorSnapshotHistory(history, board("a", "b"), {
      selectionBefore: select("a"),
      selectionAfter: select("b"),
    });
    expect(history.selection).toEqual(select("b"));
    history = commitEditorSnapshotHistory(history, board("a", "b", "c"), {
      selectionBefore: select("a", "b"),
      selectionAfter: select("c"),
    });

    history = undoEditorSnapshotHistory(history);
    expect(history.present).toEqual(board("a", "b"));
    expect(history.selection).toEqual(select("a", "b"));
    history = undoEditorSnapshotHistory(history);
    expect(history.present).toEqual(board("a"));
    expect(history.selection).toEqual(select("a"));

    history = redoEditorSnapshotHistory(history);
    expect(history.selection).toEqual(select("b"));
    history = redoEditorSnapshotHistory(history);
    expect(history.present).toEqual(board("a", "b", "c"));
    expect(history.selection).toEqual(select("c"));
  });

  test("undoing a delete reselects the deleted item; redoing clears it again", () => {
    let history = commitEditorSnapshotHistory(
      createEditorSnapshotHistory<Board, BoardSelection>(board("a", "b")),
      board("a"),
      { selectionBefore: select("b"), selectionAfter: select() },
    );

    history = undoEditorSnapshotHistory(history);
    expect(history.selection).toEqual(select("b"));
    history = redoEditorSnapshotHistory(history);
    expect(history.selection).toEqual(select());
  });

  test("a selection change alone never adds an entry", () => {
    const history = createEditorSnapshotHistory<Board, BoardSelection>(board("a"));
    const next = commitEditorSnapshotHistory(history, board("a"), {
      equals: boardEquals,
      selectionBefore: select(),
      selectionAfter: select("a"),
    });
    expect(next).toBe(history);
    expect(next.canUndo).toBe(false);
  });

  test("one side of the selection defaults to the other, and null is a recordable selection", () => {
    let history = createEditorSnapshotHistory<Board, BoardSelection | null>(board());
    history = commitEditorSnapshotHistory(history, board("a"), { selectionAfter: select("a") });
    history = commitEditorSnapshotHistory(history, board("a", "b"), { selectionBefore: null });
    expect(history.pastSelections).toEqual([
      { before: select("a"), after: select("a") },
      { before: null, after: null },
    ]);
    expect(history.selection).toBeNull();
  });

  test("records the selection an edit produced after its document was committed", () => {
    let history = commitEditorSnapshotHistory(
      createEditorSnapshotHistory<Board, BoardSelection>(board("a")),
      board("a", "b"),
      { selectionBefore: select("a") },
    );
    history = recordEditorSnapshotHistorySelectionAfter(history, select("b"));
    expect(history.past).toHaveLength(1);
    expect(history.selection).toEqual(select("b"));

    history = redoEditorSnapshotHistory(undoEditorSnapshotHistory(history));
    expect(history.selection).toEqual(select("b"));

    // Without an entry there is nothing to record against.
    const fresh = createEditorSnapshotHistory<Board, BoardSelection>(board("a"));
    expect(recordEditorSnapshotHistorySelectionAfter(fresh, select("a"))).toBe(fresh);
  });

  test("keeps selections aligned with entries under the history limit", () => {
    let history = createEditorSnapshotHistory<Board, BoardSelection>(board());
    history = commitEditorSnapshotHistory(history, board("a"), {
      limit: 1,
      selectionBefore: select(),
      selectionAfter: select("a"),
    });
    history = commitEditorSnapshotHistory(history, board("a", "b"), {
      limit: 1,
      selectionBefore: select("a"),
      selectionAfter: select("b"),
    });
    expect(history.past).toHaveLength(1);
    expect(history.pastSelections).toHaveLength(1);

    history = undoEditorSnapshotHistory(history);
    expect(history.present).toEqual(board("a"));
    expect(history.selection).toEqual(select("a"));

    const unbounded = commitEditorSnapshotHistory(history, board("z"), {
      limit: 0,
      selectionAfter: select("z"),
    });
    expect(unbounded.past).toEqual([]);
    expect(unbounded.pastSelections).toEqual([]);
  });

  test("entries without a recorded selection restore none, including stored histories", () => {
    // A history stored without flags or selections, such as one persisted before they existed.
    const stored = { past: [board("a")], present: board("a", "b"), future: [] };
    const undone = undoEditorSnapshotHistory<Board, BoardSelection>(stored);
    expect(undone).toMatchObject({ present: board("a"), canUndo: false, canRedo: true });
    expect(undone.selection).toBeUndefined();
    expect(redoEditorSnapshotHistory(undone).selection).toBeUndefined();

    // An entry recorded after one without selection pads the older one with `null`.
    const mixed = commitEditorSnapshotHistory(stored, board("a", "b", "c"), {
      selectionAfter: select("c"),
    });
    expect(mixed.pastSelections).toEqual([null, { before: select("c"), after: select("c") }]);
    const twiceUndone = undoEditorSnapshotHistory(undoEditorSnapshotHistory(mixed));
    expect(twiceUndone.present).toEqual(board("a"));
    expect(twiceUndone.selection).toBeUndefined();
    expect(twiceUndone.futureSelections).toEqual([
      null,
      { before: select("c"), after: select("c") },
    ]);
  });

  test("histories committed without selections keep the original shape", () => {
    let history = createEditorSnapshotHistory(board("a"));
    history = commitEditorSnapshotHistory(history, board("a", "b"));
    history = undoEditorSnapshotHistory(
      redoEditorSnapshotHistory(undoEditorSnapshotHistory(history)),
    );
    expect(Object.keys(history).sort()).toEqual([
      "canRedo",
      "canUndo",
      "future",
      "past",
      "present",
    ]);
  });
});

describe("snapshot history view state", () => {
  test("a view change updates the present without adding an entry", () => {
    let history = createEditorSnapshotHistory(board("a"));
    history = commitEditorSnapshotHistory(history, panned(board("a"), 40), viewOptions);
    history = commitEditorSnapshotHistory(history, panned(board("a"), 40, 1.5), viewOptions);
    expect(history.canUndo).toBe(false);
    expect(history.present.viewport).toEqual({ x: 40, zoom: 1.5 });

    const unchanged = commitEditorSnapshotHistory(
      history,
      panned(board("a"), 40, 1.5),
      viewOptions,
    );
    expect(unchanged).toBe(history);
  });

  test("without withView the view is part of the snapshot, as before", () => {
    const history = commitEditorSnapshotHistory(
      createEditorSnapshotHistory(board("a")),
      panned(board("a"), 40),
      { equals: boardEquals },
    );
    expect(history.canUndo).toBe(true);
  });

  test("undo after an edit and a pan reverts the edit and keeps the view; redo keeps it too", () => {
    let history = createEditorSnapshotHistory(panned(board("a"), 0));
    history = commitEditorSnapshotHistory(history, panned(board("a", "b"), 0), viewOptions);
    history = commitEditorSnapshotHistory(history, panned(board("a", "b"), 120), viewOptions);
    expect(history.past).toHaveLength(1);

    history = undoEditorSnapshotHistory(history, viewOptions);
    expect(history.present).toEqual(panned(board("a"), 120));
    expect(history.canUndo).toBe(false);

    history = commitEditorSnapshotHistory(history, panned(board("a"), 300), viewOptions);
    expect(history.canRedo).toBe(true);
    history = redoEditorSnapshotHistory(history, viewOptions);
    expect(history.present).toEqual(panned(board("a", "b"), 300));
  });

  test("an edit followed by a focus on its result is one undo step", () => {
    let history = createEditorSnapshotHistory(panned(board("collapsed"), 0));
    history = commitEditorSnapshotHistory(history, panned(board("expanded"), 0), viewOptions);
    history = commitEditorSnapshotHistory(
      history,
      panned(board("expanded"), -200, 1.25),
      viewOptions,
    );
    expect(history.past).toHaveLength(1);

    history = undoEditorSnapshotHistory(history, viewOptions);
    expect(history.present).toEqual(panned(board("collapsed"), -200, 1.25));
    expect(history.canUndo).toBe(false);
  });
});

describe("snapshot history gestures", () => {
  test("transient frames coalesce into one entry from the gesture's start", () => {
    let history = commitEditorSnapshotHistory(
      createEditorSnapshotHistory<Board, BoardSelection>(board("a")),
      board("a", "b"),
    );
    history = commitEditorSnapshotHistory(history, board("a", "b", "1"), { transient: true });
    history = commitEditorSnapshotHistory(history, board("a", "b", "2"), { transient: true });
    expect(history.past).toEqual([board("a")]);
    expect(history.gestureStart).toEqual(board("a", "b"));
    expect(history.present).toEqual(board("a", "b", "2"));

    history = commitEditorSnapshotHistory(history, board("a", "b", "3"), {
      selectionBefore: select("b"),
      selectionAfter: select("3"),
    });
    expect(history.gestureStart).toBeUndefined();
    expect(history.past).toEqual([board("a"), board("a", "b")]);
    expect(history.selection).toEqual(select("3"));

    history = undoEditorSnapshotHistory(history);
    expect(history.present).toEqual(board("a", "b"));
    expect(history.selection).toEqual(select("b"));
  });

  test("a gesture that ends where it began records nothing and keeps redo", () => {
    let history = undoEditorSnapshotHistory(
      commitEditorSnapshotHistory(createEditorSnapshotHistory(board("a")), board("a", "b")),
    );
    history = commitEditorSnapshotHistory(history, board("a", "moved"), { transient: true });
    expect(history.canRedo).toBe(true);

    // Cancelling commits the gesture's start.
    history = commitEditorSnapshotHistory(history, history.gestureStart ?? history.present, {
      equals: boardEquals,
    });
    expect(history).toMatchObject({ present: board("a"), canUndo: false, canRedo: true });
    expect(history.gestureStart).toBeUndefined();

    const unchangedFrame = commitEditorSnapshotHistory(history, history.present, {
      transient: true,
    });
    expect(unchangedFrame).toBe(history);
  });

  test("a gesture that only moved the view ends without an entry and keeps the view", () => {
    let history = createEditorSnapshotHistory(board("a"));
    history = commitEditorSnapshotHistory(history, panned(board("moved"), 0), {
      ...viewOptions,
      transient: true,
    });
    history = commitEditorSnapshotHistory(history, panned(board("a"), 80), viewOptions);
    expect(history.canUndo).toBe(false);
    expect(history.gestureStart).toBeUndefined();
    expect(history.present).toEqual(panned(board("a"), 80));
  });

  test("undo and redo during a gesture drop its transient frames", () => {
    let history = commitEditorSnapshotHistory(createEditorSnapshotHistory(board("a")), board("b"));
    history = commitEditorSnapshotHistory(history, board("b", "frame"), { transient: true });

    const undone = undoEditorSnapshotHistory(history);
    expect(undone).toMatchObject({ present: board("a"), future: [board("b")] });
    expect(undone.gestureStart).toBeUndefined();

    let redoable = undoEditorSnapshotHistory(history);
    redoable = commitEditorSnapshotHistory(redoable, board("a", "frame"), { transient: true });
    const redone = redoEditorSnapshotHistory(redoable);
    expect(redone).toMatchObject({ past: [board("a")], present: board("b"), future: [] });
    expect(redone.gestureStart).toBeUndefined();
  });

  test("a history mid-gesture with selections survives a JSON roundtrip", () => {
    let history = commitEditorSnapshotHistory(
      createEditorSnapshotHistory<Board, BoardSelection>(board("a")),
      board("a", "b"),
      { selectionAfter: select("b") },
    );
    history = commitEditorSnapshotHistory(history, board("a", "b", "frame"), { transient: true });

    const restored = JSON.parse(JSON.stringify(history)) as typeof history;
    expect(restored).toEqual(history);
    const ended = commitEditorSnapshotHistory(restored, board("a", "b", "dropped"), {
      selectionAfter: select("dropped"),
    });
    expect(ended.past).toEqual([board("a"), board("a", "b")]);
    expect(undoEditorSnapshotHistory(ended).selection).toEqual(select("dropped"));
  });
});

describe("transaction history", () => {
  test("pushes, undoes, redoes, and restores selections", () => {
    let history = createEditorTransactionHistory<string, string[]>();
    history = pushEditorTransactionHistory(history, {
      id: "tx",
      before: "before",
      after: "after",
      selectionBefore: ["a"],
      selectionAfter: ["b"],
    });

    const undone = undoEditorTransactionHistory(history, []);
    expect(undone.document).toBe("before");
    expect(undone.selection).toEqual(["a"]);
    expect(undone.transaction?.id).toBe("tx");

    const redone = redoEditorTransactionHistory(undone.history, []);
    expect(redone.document).toBe("after");
    expect(redone.selection).toEqual(["b"]);
  });

  test("keeps only the newest bounded transactions", () => {
    let history = createEditorTransactionHistory<number>();

    for (let index = 0; index < 4; index += 1) {
      history = pushEditorTransactionHistory(
        history,
        { id: `tx-${index}`, before: index, after: index + 1 },
        { limit: 2 },
      );
    }

    expect(history.undoStack.map((transaction) => transaction.id)).toEqual(["tx-2", "tx-3"]);
  });

  test("handles empty transaction history and limit zero", () => {
    const history = createEditorTransactionHistory<string>();
    expect(undoEditorTransactionHistory(history)).toEqual({ history });
    expect(
      pushEditorTransactionHistory(history, { id: "tx", before: "a", after: "b" }, { limit: 0 }),
    ).toEqual(history);
  });

  test("restores an empty (null) selection instead of the current one", () => {
    const history = pushEditorTransactionHistory(
      createEditorTransactionHistory<string, string | null>(),
      { after: "b", before: "a", id: "tx", selectionAfter: null, selectionBefore: null },
    );

    const undone = undoEditorTransactionHistory(history, "current");
    expect(undone.selection).toBeNull();
    expect(redoEditorTransactionHistory(undone.history, "current").selection).toBeNull();
  });
});

function deepEqual<T>(left: T, right: T) {
  return JSON.stringify(left) === JSON.stringify(right);
}
