import { describe, expect, test } from "vitest";

import type { EditorConformanceSuite } from "./conformance.js";
import { checkEditorConformanceSuite } from "./conformance.js";
import {
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  createEditorTransactionHistory,
  pushEditorTransactionHistory,
  redoEditorSnapshotHistory,
  redoEditorTransactionHistory,
  undoEditorSnapshotHistory,
  undoEditorTransactionHistory,
  type EditorSnapshotHistory,
  type EditorTransactionHistory,
} from "./history.js";
import {
  EditorJsonParseError,
  parseEditorDocumentJson,
  type EditorDocumentAdapter,
} from "./serialization.js";

type Document = { value: number; custom?: unknown };
type Action = { delta: number };
type History = ReturnType<typeof createEditorSnapshotHistory<Document>>;
type Selection = { id: string };
type SelectionHistory = {
  document: Document;
  history: EditorTransactionHistory<Document, Selection>;
  selection: Selection;
};

type Suite = EditorConformanceSuite<Document, Action, History, string, Document, never, string>;
type SelectionSuite = EditorConformanceSuite<
  Document,
  Action,
  SelectionHistory,
  never,
  never,
  Selection
>;

const documentAdapter: EditorDocumentAdapter<Document> = {
  format: "editor-conformance-test",
  schemaVersion: 1,
  normalize: (document) => structuredClone(document),
  read(input) {
    return input as Document;
  },
};

function applyAction(document: Document, action: Action): Document {
  return {
    ...document,
    value: document.value + action.delta,
  };
}

function createSuite(): Suite {
  return {
    createDocument: (): Document => ({ value: 0 }),
    actions: [{ delta: 1 }, { delta: 2 }],
    apply: applyAction,
    normalization: {
      normalize: (document: Document): Document => ({
        ...document,
        value: Math.trunc(document.value),
      }),
    },
    history: {
      create: (document: Document) => createEditorSnapshotHistory(document),
      apply: (history: History, action: Action) =>
        commitEditorSnapshotHistory(history, applyAction(history.present, action)),
      undo: undoEditorSnapshotHistory,
      redo: redoEditorSnapshotHistory,
      getDocument: (history: History) => history.present,
    },
    serialization: {
      serialize: (document: Document) => JSON.stringify(document),
      parse: (serialized: string) => JSON.parse(serialized) as Document,
      cases: [
        {
          document: {
            value: 7,
            custom: {
              plugin: "example",
              nested: [1, true, null, { label: "kept" }],
            },
          },
          name: "unknown-custom-data",
        },
      ],
    },
    migration: {
      cases: [
        {
          input: JSON.stringify({ legacyValue: 3 }),
          expectedDocument: { value: 3 },
          name: "v1",
        },
      ],
      migrate: (serialized: string): string => {
        const legacy = JSON.parse(serialized) as { legacyValue: number };
        return JSON.stringify({ value: legacy.legacyValue });
      },
      parse: (serialized: string) => JSON.parse(serialized) as Document,
    },
    persistence: {
      serialize: (document: Document) => structuredClone(document),
      parse: (persisted: Document) => structuredClone(persisted),
    },
    invalidImports: {
      cases: [{ input: "{", name: "invalid-json" }],
      attempt(document, input) {
        try {
          return {
            document: parseEditorDocumentJson(input, documentAdapter),
            diagnostics: [],
          };
        } catch (error) {
          if (error instanceof EditorJsonParseError) {
            return {
              document,
              diagnostics: error.issues,
            };
          }
          throw error;
        }
      },
    },
  };
}

function createSelectionSuite(): SelectionSuite {
  return {
    createDocument: (): Document => ({ value: 0 }),
    actions: [{ delta: 1 }, { delta: 2 }],
    apply: applyAction,
    history: {
      create(document) {
        return {
          document,
          history: createEditorTransactionHistory<Document, Selection>(),
          selection: { id: "initial" },
        };
      },
      apply(state, action) {
        const document = applyAction(state.document, action);
        const selection = { id: `value-${document.value}` };
        return {
          document,
          history: pushEditorTransactionHistory(state.history, {
            after: document,
            before: state.document,
            id: `value-${document.value}`,
            selectionAfter: selection,
            selectionBefore: state.selection,
          }),
          selection,
        };
      },
      undo(state) {
        const result = undoEditorTransactionHistory(state.history, state.selection);
        return {
          document: result.document ?? state.document,
          history: result.history,
          selection: result.selection ?? state.selection,
        };
      },
      redo(state) {
        const result = redoEditorTransactionHistory(state.history, state.selection);
        return {
          document: result.document ?? state.document,
          history: result.history,
          selection: result.selection ?? state.selection,
        };
      },
      getDocument: (state) => state.document,
      getSelection: (state) => state.selection,
    },
  };
}

describe("editor conformance", () => {
  test("accepts deterministic transitions, normalization, history, migration, roundtrips, and invalid import handling", () => {
    expect(checkEditorConformanceSuite(createSuite())).toEqual({ ok: true, issues: [] });
  });

  test("accepts transaction history that restores selection on undo and redo", () => {
    expect(checkEditorConformanceSuite(createSelectionSuite())).toEqual({ ok: true, issues: [] });
  });

  test("accepts snapshot history with per-entry selections and coalesced, cancelled gestures", () => {
    type SnapshotSelectionHistory = EditorSnapshotHistory<Document, Selection>;
    const initialSelection: Selection = { id: "initial" };
    const selectionOf = (history: SnapshotSelectionHistory) =>
      history.selection ?? initialSelection;
    const suite: EditorConformanceSuite<
      Document,
      Action,
      SnapshotSelectionHistory,
      never,
      never,
      Selection
    > = {
      createDocument: (): Document => ({ value: 0 }),
      actions: [{ delta: 1 }, { delta: 2 }],
      apply: applyAction,
      history: {
        create: (document) => createEditorSnapshotHistory<Document, Selection>(document),
        apply(history, action) {
          // Each action is a drag: two transient frames, then one committed entry.
          const target = applyAction(history.present, action);
          let next = commitEditorSnapshotHistory(
            history,
            { value: target.value - 0.5 },
            {
              transient: true,
            },
          );
          next = commitEditorSnapshotHistory(
            next,
            { value: target.value - 0.25 },
            {
              transient: true,
            },
          );
          return commitEditorSnapshotHistory(next, target, {
            selectionBefore: selectionOf(history),
            selectionAfter: { id: `value-${target.value}` },
          });
        },
        undo: (history) => undoEditorSnapshotHistory(history),
        redo: (history) => redoEditorSnapshotHistory(history),
        getDocument: (history) => history.present,
        getSelection: selectionOf,
      },
      interactions: {
        cancelled: [
          {
            name: "drag",
            cancel(history) {
              const dragged = commitEditorSnapshotHistory(
                history,
                { value: 99 },
                {
                  transient: true,
                },
              );
              return commitEditorSnapshotHistory(dragged, dragged.gestureStart ?? dragged.present);
            },
          },
        ],
      },
    };

    expect(checkEditorConformanceSuite(suite)).toEqual({ ok: true, issues: [] });
  });

  test("detects in-place document mutation", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite<
      Document,
      Action,
      History,
      string,
      Document,
      never,
      string
    >({
      ...suite,
      history: undefined,
      apply(document, action) {
        document.value += action.delta;
        return document;
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          capability: "transition",
          message: expect.stringContaining("mutated"),
        }),
      ]),
    );
  });

  test("reports non-idempotent normalization independently", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite({
      ...suite,
      normalization: {
        normalize: (document: Document): Document => ({ value: document.value + 1 }),
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        capability: "normalization",
        message: expect.stringContaining("already normalized"),
      }),
    ]);
  });

  test("reports migration mismatches with the case name", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite({
      ...suite,
      migration: {
        cases: [{ input: "legacy", expectedDocument: { value: 3 }, name: "v1" }],
        migrate: (serialized: string) => serialized,
        parse: (_serialized: string): Document => ({ value: -1 }),
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        capability: "migration",
        path: "v1",
        message: expect.stringContaining("expected document"),
      }),
    ]);
  });

  test("reports named serialization cases that lose custom data", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite({
      ...suite,
      serialization: {
        serialize: (document: Document) => JSON.stringify({ value: document.value }),
        parse: (serialized: string) => JSON.parse(serialized) as Document,
        cases: suite.serialization?.cases,
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        capability: "serialization",
        path: "unknown-custom-data",
        message: expect.stringContaining("roundtrip changed"),
      }),
    ]);
  });

  test("reports broken persistence roundtrips independently", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite<
      Document,
      Action,
      History,
      string,
      number,
      never,
      string
    >({
      ...suite,
      persistence: {
        serialize: (document: Document) => document.value,
        parse: (_value: number): Document => ({ value: -1 }),
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([expect.objectContaining({ capability: "persistence" })]);
  });

  test("reports invalid imports without structured diagnostics", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite({
      ...suite,
      invalidImports: {
        cases: [{ input: "{", name: "invalid-json" }],
        attempt: (document: Document) => ({ document, diagnostics: [] }),
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        capability: "import",
        path: "invalid-json",
        message: expect.stringContaining("structured diagnostics"),
      }),
    ]);
  });

  test("reports invalid imports that replace the document", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite({
      ...suite,
      invalidImports: {
        cases: [{ input: "{", name: "invalid-json" }],
        attempt: (_document: Document) => ({
          document: { value: 999 },
          diagnostics: [{ path: "", message: "Invalid JSON." }],
        }),
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        capability: "import",
        path: "invalid-json",
        message: expect.stringContaining("changed the editor document"),
      }),
    ]);
  });

  test("reports invalid imports that mutate the original document", () => {
    const suite = createSuite();
    const result = checkEditorConformanceSuite({
      ...suite,
      invalidImports: {
        cases: [{ input: "{", name: "invalid-json" }],
        attempt(document: Document) {
          document.value = 999;
          return {
            document,
            diagnostics: [{ path: "", message: "Invalid JSON." }],
          };
        },
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        capability: "import",
        path: "invalid-json",
        message: expect.stringContaining("mutated the original editor document"),
      }),
    ]);
  });

  test("reports when undo does not restore selection", () => {
    const suite = createSelectionSuite();
    const history = suite.history;
    if (!history) {
      throw new Error("Selection suite requires history.");
    }

    const result = checkEditorConformanceSuite({
      ...suite,
      history: {
        ...history,
        undo(state) {
          const restored = history.undo(state);
          return { ...restored, selection: { id: "wrong-after-undo" } };
        },
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          capability: "history",
          message: expect.stringContaining("initial selection"),
        }),
      ]),
    );
  });

  test("reports when redo does not restore selection", () => {
    const suite = createSelectionSuite();
    const history = suite.history;
    if (!history) {
      throw new Error("Selection suite requires history.");
    }

    const result = checkEditorConformanceSuite({
      ...suite,
      history: {
        ...history,
        redo(state) {
          const restored = history.redo(state);
          return { ...restored, selection: { id: "wrong-after-redo" } };
        },
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          capability: "history",
          message: expect.stringContaining("final selection"),
        }),
      ]),
    );
  });
});

describe("read-only, dirty-state and cancelled-interaction conformance", () => {
  type DirtyState = { document: Document; dirty: boolean };
  type DeltaAction = { delta: number };

  function createBehaviorSuite(): EditorConformanceSuite<
    Document,
    DeltaAction,
    History,
    never,
    never,
    never,
    never,
    DirtyState
  > {
    return {
      createDocument: (): Document => ({ value: 0 }),
      // `delta: 0` is an action without a semantic edit, such as a selection change.
      actions: [{ delta: 1 }, { delta: 0 }, { delta: 2 }],
      apply: applyAction,
      history: {
        create: (document: Document) => createEditorSnapshotHistory(document),
        apply: (history: History, action: DeltaAction) =>
          commitEditorSnapshotHistory(history, applyAction(history.present, action)),
        undo: undoEditorSnapshotHistory,
        redo: redoEditorSnapshotHistory,
        getDocument: (history: History) => history.present,
      },
      readOnly: { execute: (document) => document },
      dirtyState: {
        create: (document) => ({ document, dirty: false }),
        apply(state, action) {
          const document = applyAction(state.document, action);
          return { document, dirty: state.dirty || document.value !== state.document.value };
        },
        markSaved: (state) => ({ ...state, dirty: false }),
        isDirty: (state) => state.dirty,
        getDocument: (state) => state.document,
      },
      interactions: {
        // A drag previews on a copy and is dropped on cancel; history is untouched.
        cancelled: [{ name: "drag", cancel: (history) => history }],
      },
    };
  }

  function issuesFor(capability: string, suite: ReturnType<typeof createBehaviorSuite>) {
    return checkEditorConformanceSuite(suite).issues.filter(
      (issue) => issue.capability === capability,
    );
  }

  test("accepts conforming read-only, dirty-state and interaction behavior", () => {
    expect(checkEditorConformanceSuite(createBehaviorSuite())).toEqual({ ok: true, issues: [] });
  });

  test("reports read-only commands that change or mutate the document", () => {
    const changing = createBehaviorSuite();
    changing.readOnly = { execute: (document, action) => applyAction(document, action) };
    expect(issuesFor("readOnly", changing)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: expect.stringContaining("changed the read-only"),
          path: "actions[0]",
        }),
      ]),
    );

    const mutating = createBehaviorSuite();
    mutating.readOnly = {
      execute(document, action) {
        document.value += action.delta;
        return { ...document, value: document.value - action.delta };
      },
    };
    expect(issuesFor("readOnly", mutating)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: expect.stringContaining("in place") }),
      ]),
    );
  });

  test("reports dirty flags that change without a semantic edit or survive saving", () => {
    const base = createBehaviorSuite();
    const adapter = base.dirtyState!;
    const alwaysDirty = createBehaviorSuite();
    alwaysDirty.dirtyState = { ...adapter, create: (document) => ({ document, dirty: true }) };
    expect(issuesFor("dirtyState", alwaysDirty).map((issue) => issue.message)).toEqual(
      expect.arrayContaining([expect.stringContaining("starts dirty")]),
    );

    const noOpMarksDirty = createBehaviorSuite();
    noOpMarksDirty.dirtyState = {
      ...adapter,
      // A selection change clears the flag, and saving does nothing.
      apply: (state, action) => ({
        document: applyAction(state.document, action),
        dirty: action.delta !== 0,
      }),
      markSaved: (state) => state,
    };
    const messages = issuesFor("dirtyState", noOpMarksDirty).map((issue) => issue.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringContaining("without a semantic document edit"),
        expect.stringContaining("left it dirty"),
      ]),
    );

    const neverDirty = createBehaviorSuite();
    neverDirty.dirtyState = {
      ...adapter,
      apply: (state, action) => ({ document: applyAction(state.document, action), dirty: false }),
    };
    expect(issuesFor("dirtyState", neverDirty)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: expect.stringContaining("did not mark"),
          path: "actions[0]",
        }),
      ]),
    );
  });

  test("reports cancelled interactions that change the document or enter history", () => {
    const committing = createBehaviorSuite();
    committing.interactions = {
      cancelled: [
        {
          name: "drag",
          cancel: (history) =>
            commitEditorSnapshotHistory(history, { value: history.present.value + 5 }),
        },
      ],
    };
    expect(issuesFor("interaction", committing).map((issue) => issue.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("changed the document"),
        expect.stringContaining("entered history"),
      ]),
    );

    const withoutHistory = createBehaviorSuite();
    delete withoutHistory.history;
    expect(issuesFor("interaction", withoutHistory)).toEqual([
      expect.objectContaining({ message: expect.stringContaining("need a history adapter") }),
    ]);
  });
});
