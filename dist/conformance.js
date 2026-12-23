import {
  createStableEditorJsonEquals,
  stableEditorJsonStringify
} from "./chunk-BKS7MGEC.js";

// src/conformance/behavior.ts
function checkReadOnlyConformance(suite, adapter, equals, issues) {
  suite.actions.forEach((action, index) => {
    const document = suite.createDocument();
    const snapshot = stableEditorJsonStringify(document);
    const result = adapter.execute(document, action);
    if (!equals(document, result)) {
      issues.push({
        capability: "readOnly",
        message: `A command changed the read-only document from ${snapshot} to ${stableEditorJsonStringify(result)}.`,
        path: `actions[${index}]`
      });
    }
    if (stableEditorJsonStringify(document) !== snapshot) {
      issues.push({
        capability: "readOnly",
        message: "A command mutated the read-only document in place.",
        path: `actions[${index}]`
      });
    }
  });
}
function checkDirtyStateConformance(suite, adapter, equals, issues) {
  let state = adapter.create(suite.createDocument());
  if (adapter.isDirty(state)) {
    issues.push({ capability: "dirtyState", message: "A new editor state starts dirty." });
  }
  suite.actions.forEach((action, index) => {
    const before = adapter.getDocument(state);
    const wasDirty = adapter.isDirty(state);
    state = adapter.apply(state, action);
    const edited = !equals(before, adapter.getDocument(state));
    const dirty = adapter.isDirty(state);
    if (edited && !dirty) {
      issues.push({
        capability: "dirtyState",
        message: "A semantic document edit did not mark the state dirty.",
        path: `actions[${index}]`
      });
    }
    if (!edited && dirty !== wasDirty) {
      issues.push({
        capability: "dirtyState",
        message: `An action without a semantic document edit changed dirty from ${String(wasDirty)} to ${String(dirty)}.`,
        path: `actions[${index}]`
      });
    }
  });
  state = adapter.markSaved(state);
  if (adapter.isDirty(state)) {
    issues.push({ capability: "dirtyState", message: "Marking the state saved left it dirty." });
  }
}
function checkInteractionConformance(suite, adapter, equals, issues) {
  const historyAdapter = suite.history;
  if (!historyAdapter) {
    issues.push({
      capability: "interaction",
      message: "Cancelled-interaction checks need a history adapter."
    });
    return;
  }
  const settled = suite.actions.reduce(
    (history, action) => historyAdapter.apply(history, action),
    historyAdapter.create(suite.createDocument())
  );
  const settledDocument = historyAdapter.getDocument(settled);
  const undoneDocument = historyAdapter.getDocument(historyAdapter.undo(settled));
  for (const interaction of adapter.cancelled) {
    const cancelled = interaction.cancel(settled);
    const path = interaction.name;
    if (!equals(historyAdapter.getDocument(cancelled), settledDocument)) {
      issues.push({
        capability: "interaction",
        message: "A cancelled interaction changed the document.",
        ...path ? { path } : {}
      });
    }
    if (!equals(historyAdapter.getDocument(historyAdapter.undo(cancelled)), undoneDocument)) {
      issues.push({
        capability: "interaction",
        message: "A cancelled interaction entered history: undo no longer reverts the last action.",
        ...path ? { path } : {}
      });
    }
  }
}

// src/conformance.ts
var EditorConformanceError = class extends Error {
  issues;
  constructor(issues) {
    super(formatEditorConformanceIssues(issues));
    this.name = "EditorConformanceError";
    this.issues = issues;
  }
};
function checkEditorConformanceSuite(suite) {
  const issues = [];
  const equals = suite.equals ?? createStableEditorJsonEquals();
  const firstInitial = suite.createDocument();
  const firstInitialSnapshot = stableEditorJsonStringify(firstInitial);
  const firstFinal = applySequence(firstInitial, suite.actions, suite.apply);
  const secondInitial = suite.createDocument();
  const secondFinal = applySequence(secondInitial, suite.actions, suite.apply);
  if (!equals(firstFinal, secondFinal)) {
    issues.push({
      capability: "transition",
      message: `Applying the same action sequence produced different results: ${stableEditorJsonStringify(firstFinal)} vs ${stableEditorJsonStringify(secondFinal)}.`
    });
  }
  if (stableEditorJsonStringify(firstInitial) !== firstInitialSnapshot) {
    issues.push({
      capability: "transition",
      message: "Applying the action sequence mutated the original document in place."
    });
  }
  if (suite.normalization) {
    checkNormalizationConformance(firstFinal, suite.normalization, equals, issues);
  }
  if (suite.history && suite.actions.length > 0) {
    checkHistoryConformance(suite, firstFinal, equals, issues);
  }
  if (suite.serialization) {
    checkRoundtrip("serialization", firstFinal, suite.serialization, equals, issues);
  }
  if (suite.migration) {
    checkMigrationConformance(suite.migration, equals, issues);
  }
  if (suite.persistence) {
    checkRoundtrip("persistence", firstFinal, suite.persistence, equals, issues);
  }
  if (suite.invalidImports) {
    checkInvalidImportConformance(suite, suite.invalidImports, equals, issues);
  }
  if (suite.readOnly) {
    checkReadOnlyConformance(suite, suite.readOnly, equals, issues);
  }
  if (suite.dirtyState) {
    checkDirtyStateConformance(suite, suite.dirtyState, equals, issues);
  }
  if (suite.interactions) {
    checkInteractionConformance(suite, suite.interactions, equals, issues);
  }
  return { ok: issues.length === 0, issues };
}
function assertEditorConformanceSuite(suite) {
  const result = checkEditorConformanceSuite(suite);
  if (!result.ok) {
    throw new EditorConformanceError(result.issues);
  }
}
function applySequence(initialDocument, actions, apply) {
  return actions.reduce((document, action) => apply(document, action), initialDocument);
}
function checkNormalizationConformance(document, adapter, equals, issues) {
  const normalized = adapter.normalize(document);
  const normalizedSnapshot = stableEditorJsonStringify(normalized);
  const renormalized = adapter.normalize(normalized);
  if (!equals(normalized, renormalized) || stableEditorJsonStringify(renormalized) !== normalizedSnapshot) {
    issues.push({
      capability: "normalization",
      message: "Normalizing an already normalized document changed its semantic result."
    });
  }
}
function checkHistoryConformance(suite, expectedFinal, equals, issues) {
  const historyAdapter = suite.history;
  if (!historyAdapter) {
    return;
  }
  const expectedInitial = suite.createDocument();
  let history = historyAdapter.create(suite.createDocument());
  const initialSelectionFingerprint = getSelectionFingerprint(historyAdapter, history);
  for (const action of suite.actions) {
    history = historyAdapter.apply(history, action);
  }
  const finalSelectionFingerprint = getSelectionFingerprint(historyAdapter, history);
  if (!equals(historyAdapter.getDocument(history), expectedFinal)) {
    issues.push({
      capability: "history",
      message: "History-backed application does not match direct action application."
    });
  }
  for (let index = 0; index < suite.actions.length; index += 1) {
    history = historyAdapter.undo(history);
  }
  if (!equals(historyAdapter.getDocument(history), expectedInitial)) {
    issues.push({
      capability: "history",
      message: "Undoing the complete action sequence did not restore the initial document."
    });
  }
  if (initialSelectionFingerprint !== void 0 && getSelectionFingerprint(historyAdapter, history) !== initialSelectionFingerprint) {
    issues.push({
      capability: "history",
      message: "Undoing the complete action sequence did not restore the initial selection."
    });
  }
  for (let index = 0; index < suite.actions.length; index += 1) {
    history = historyAdapter.redo(history);
  }
  if (!equals(historyAdapter.getDocument(history), expectedFinal)) {
    issues.push({
      capability: "history",
      message: "Redoing the complete action sequence did not restore the final document."
    });
  }
  if (finalSelectionFingerprint !== void 0 && getSelectionFingerprint(historyAdapter, history) !== finalSelectionFingerprint) {
    issues.push({
      capability: "history",
      message: "Redoing the complete action sequence did not restore the final selection."
    });
  }
}
function getSelectionFingerprint(adapter, history) {
  if (!adapter.getSelection) {
    return void 0;
  }
  const selection = adapter.getSelection(history);
  return adapter.selectionFingerprint ? adapter.selectionFingerprint(selection) : `json:${stableEditorJsonStringify(selection)}`;
}
function checkMigrationConformance(adapter, equals, issues) {
  for (const migrationCase of adapter.cases) {
    const migratedDocument = adapter.parse(adapter.migrate(migrationCase.input));
    if (!equals(migratedDocument, migrationCase.expectedDocument)) {
      issues.push({
        capability: "migration",
        message: `Migrating serialized input changed the expected document from ${stableEditorJsonStringify(migrationCase.expectedDocument)} to ${stableEditorJsonStringify(migratedDocument)}.`,
        ...migrationCase.name ? { path: migrationCase.name } : {}
      });
    }
  }
}
function checkRoundtrip(capability, document, adapter, equals, issues) {
  checkRoundtripDocument(capability, document, adapter, equals, issues);
  for (const roundtripCase of adapter.cases ?? []) {
    checkRoundtripDocument(
      capability,
      roundtripCase.document,
      adapter,
      equals,
      issues,
      roundtripCase.name
    );
  }
}
function checkRoundtripDocument(capability, document, adapter, equals, issues, path) {
  const roundtripped = adapter.parse(adapter.serialize(document));
  if (!equals(document, roundtripped)) {
    issues.push({
      capability,
      message: `${capability} roundtrip changed the document from ${stableEditorJsonStringify(document)} to ${stableEditorJsonStringify(roundtripped)}.`,
      ...path ? { path } : {}
    });
  }
}
function checkInvalidImportConformance(suite, adapter, equals, issues) {
  for (const importCase of adapter.cases) {
    const initialDocument = suite.createDocument();
    const initialSnapshot = stableEditorJsonStringify(initialDocument);
    const result = adapter.attempt(initialDocument, importCase.input);
    const path = importCase.name;
    if (result.diagnostics.length === 0 || !result.diagnostics.every(isStructuredImportDiagnostic)) {
      issues.push({
        capability: "import",
        message: "Invalid import did not return structured diagnostics.",
        ...path ? { path } : {}
      });
    }
    if (!equals(initialDocument, result.document)) {
      issues.push({
        capability: "import",
        message: `Invalid import changed the editor document from ${initialSnapshot} to ${stableEditorJsonStringify(result.document)}.`,
        ...path ? { path } : {}
      });
    }
    if (stableEditorJsonStringify(initialDocument) !== initialSnapshot) {
      issues.push({
        capability: "import",
        message: "Invalid import mutated the original editor document in place.",
        ...path ? { path } : {}
      });
    }
  }
}
function isStructuredImportDiagnostic(diagnostic) {
  return typeof diagnostic === "object" && diagnostic !== null && typeof diagnostic.message === "string" && diagnostic.message.length > 0 && (diagnostic.path === void 0 || typeof diagnostic.path === "string");
}
function formatEditorConformanceIssues(issues) {
  if (issues.length === 0) {
    return "Editor conformance failed.";
  }
  return issues.map((issue) => `${issue.capability}: ${issue.message}`).join("; ");
}
export {
  EditorConformanceError,
  assertEditorConformanceSuite,
  checkEditorConformanceSuite
};
