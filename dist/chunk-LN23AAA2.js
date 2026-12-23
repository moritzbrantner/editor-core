import {
  EditorJsonParseError,
  EditorMigrationError
} from "./chunk-LMTGSFVQ.js";
import {
  commitEditorRuntime,
  createEditorRuntime
} from "./chunk-FXCMGUQB.js";
import {
  createEditorCommands
} from "./chunk-ZY4DYO6Z.js";
import {
  countEditorTelemetryIssues
} from "./chunk-YM33N5R2.js";
import {
  isEditorRecord
} from "./chunk-JQNLVQN3.js";
import {
  createEditorTransactionHistory,
  pushEditorTransactionHistory,
  redoEditorTransactionHistory,
  undoEditorTransactionHistory
} from "./chunk-JKPQFWDB.js";

// src/operations/runtime.ts
var operationRuntimeOptionsByState = /* @__PURE__ */ new WeakMap();
function createEditorOperationRuntime(options) {
  const runtime = createEditorRuntime({
    ...options,
    history: {
      ...options.history,
      limit: 0
    }
  });
  return withOperationRuntimeFlags(
    {
      issues: [],
      lastMergeKey: null,
      operationHistory: createEditorTransactionHistory(),
      runtime
    },
    options
  );
}
function replaceEditorOperationRuntimeCoreState(state, runtime, options = {}) {
  const runtimeOptions = getOperationRuntimeOptions(state);
  const operationHistory = options.clearOperationHistory ? createEditorTransactionHistory() : state.operationHistory;
  return withOperationRuntimeFlags(
    {
      issues: options.clearIssues ? [] : state.issues,
      lastMergeKey: options.clearOperationHistory ? null : state.lastMergeKey,
      operationHistory,
      runtime
    },
    runtimeOptions
  );
}
function applyEditorOperation(state, operation, options = {}) {
  const runtimeOptions = getOperationRuntimeOptions(state);
  const { telemetry } = runtimeOptions;
  const startedAt = telemetry?.now();
  const report = (status, next, merged = false) => {
    reportOperationApply(telemetry, startedAt, {
      ...countEditorTelemetryIssues(issues),
      merged,
      operationId: operation.id,
      revision: next.runtime.revision,
      status
    });
    return next;
  };
  const issues = preflightEditorOperation(state, operation);
  if (issues.some((issue) => issue.severity !== "warning")) {
    return report(
      "rejected",
      withOperationRuntimeFlags(
        {
          ...state,
          issues
        },
        runtimeOptions
      )
    );
  }
  const before = state.runtime.document;
  const selectionBefore = operation.selectionBefore === void 0 ? state.runtime.selection : operation.selectionBefore;
  const after = operation.apply(before);
  const commitOptions = {
    origin: operation.origin
  };
  if (operation.selectionAfter !== void 0) {
    commitOptions.selection = operation.selectionAfter;
  }
  const runtime = commitEditorRuntime(state.runtime, after, commitOptions);
  const documentChanged = runtime.revision !== state.runtime.revision;
  const selectionChanged = runtime.selection !== state.runtime.selection;
  if (!documentChanged && !selectionChanged) {
    return report(
      "unchanged",
      withOperationRuntimeFlags(
        {
          ...state,
          issues,
          lastMergeKey: operation.mergeKey ?? null,
          runtime
        },
        runtimeOptions
      )
    );
  }
  const transaction = {
    after: runtime.document,
    before,
    id: operation.id,
    label: operation.label,
    mergeKey: operation.mergeKey,
    selectionAfter: operation.selectionAfter ?? runtime.selection,
    selectionBefore
  };
  const recorded = options.recordHistory === false ? { history: state.operationHistory, merged: false } : pushOrMergeOperationTransaction(state, transaction, options);
  return report(
    "applied",
    withOperationRuntimeFlags(
      {
        issues,
        lastMergeKey: operation.mergeKey ?? null,
        operationHistory: recorded.history,
        runtime
      },
      runtimeOptions
    ),
    recorded.merged
  );
}
function applyEditorInteractionOperation(state, operation, options = {}) {
  return applyEditorOperation(state, withOperationOrigin(operation, options.origin), {
    merge: true
  });
}
function undoEditorOperationRuntime(state, options = {}) {
  const runtimeOptions = getOperationRuntimeOptions(state);
  const undone = undoEditorTransactionHistory(
    state.operationHistory,
    state.runtime.selection
  );
  if (undone.document === void 0) {
    runtimeOptions.telemetry?.emit("operation.undo", {
      revision: state.runtime.revision,
      status: "empty"
    });
    return withOperationRuntimeFlags(state, runtimeOptions);
  }
  const next = withOperationRuntimeFlags(
    {
      issues: [],
      lastMergeKey: null,
      operationHistory: undone.history,
      runtime: commitEditorRuntime(state.runtime, undone.document, {
        origin: options.origin,
        selection: undone.selection
      })
    },
    runtimeOptions
  );
  runtimeOptions.telemetry?.emit("operation.undo", {
    revision: next.runtime.revision,
    status: "applied"
  });
  return next;
}
function redoEditorOperationRuntime(state, options = {}) {
  const runtimeOptions = getOperationRuntimeOptions(state);
  const redone = redoEditorTransactionHistory(
    state.operationHistory,
    state.runtime.selection
  );
  if (redone.document === void 0) {
    runtimeOptions.telemetry?.emit("operation.redo", {
      revision: state.runtime.revision,
      status: "empty"
    });
    return withOperationRuntimeFlags(state, runtimeOptions);
  }
  const next = withOperationRuntimeFlags(
    {
      issues: [],
      lastMergeKey: null,
      operationHistory: redone.history,
      runtime: commitEditorRuntime(state.runtime, redone.document, {
        origin: options.origin,
        selection: redone.selection
      })
    },
    runtimeOptions
  );
  runtimeOptions.telemetry?.emit("operation.redo", {
    revision: next.runtime.revision,
    status: "applied"
  });
  return next;
}
function withOperationOrigin(operation, origin) {
  return origin === void 0 ? operation : { ...operation, origin };
}
function pushOrMergeOperationTransaction(state, transaction, options) {
  const shouldMerge = options.merge !== false && Boolean(transaction.mergeKey) && transaction.mergeKey === state.lastMergeKey;
  const lastTransaction = state.operationHistory.undoStack.at(-1);
  if (shouldMerge && lastTransaction !== void 0 && lastTransaction.mergeKey === transaction.mergeKey) {
    const mergedTransaction = {
      after: transaction.after,
      before: lastTransaction.before,
      id: lastTransaction.id,
      label: transaction.label ?? lastTransaction.label,
      mergeKey: lastTransaction.mergeKey,
      selectionAfter: transaction.selectionAfter,
      selectionBefore: lastTransaction.selectionBefore
    };
    const undoStack = state.operationHistory.undoStack.slice(0, -1);
    undoStack.push(mergedTransaction);
    return {
      history: {
        redoStack: [],
        undoStack
      },
      merged: true
    };
  }
  const limit = Math.max(
    0,
    Math.trunc(getOperationRuntimeOptions(state).operationHistoryLimit ?? 100)
  );
  return {
    history: pushEditorTransactionHistory(state.operationHistory, transaction, { limit }),
    merged: false
  };
}
function reportOperationApply(telemetry, startedAt, attributes) {
  if (telemetry && startedAt !== void 0) {
    telemetry.emit("operation.apply", attributes, { durationMs: telemetry.now() - startedAt });
  }
}
function preflightEditorOperation(state, operation) {
  const options = getOperationRuntimeOptions(state);
  return options.preflight?.({ document: state.runtime.document, operation, runtime: state.runtime }) ?? [];
}
function withOperationRuntimeFlags(state, options) {
  const runtime = {
    ...state,
    canRedo: state.operationHistory.redoStack.length > 0,
    canUndo: state.operationHistory.undoStack.length > 0
  };
  operationRuntimeOptionsByState.set(runtime, options);
  return runtime;
}
function getOperationRuntimeOptions(state) {
  const options = operationRuntimeOptionsByState.get(state);
  if (!options) {
    throw new Error(
      "Editor operation runtime state must be created by createEditorOperationRuntime."
    );
  }
  return options;
}

// src/operations/commands.ts
var defaultEditorOperationRuntimeCommandHotkeys = {
  redo: ["Mod+Shift+Z"],
  undo: ["Mod+Z"]
};
var defaultEditorOperationRuntimeCommandLabels = {
  redo: "Redo",
  undo: "Undo"
};
function createEditorOperationRuntimeCommands(options) {
  return createEditorCommands(
    [
      {
        disabled: (context) => !context.editor.canUndo,
        hotkeys: defaultEditorOperationRuntimeCommandHotkeys.undo,
        id: "undo",
        label: defaultEditorOperationRuntimeCommandLabels.undo,
        run: (context) => {
          context.setEditor(undoEditorOperationRuntime);
        }
      },
      {
        disabled: (context) => !context.editor.canRedo,
        hotkeys: defaultEditorOperationRuntimeCommandHotkeys.redo,
        id: "redo",
        label: defaultEditorOperationRuntimeCommandLabels.redo,
        run: (context) => {
          context.setEditor(redoEditorOperationRuntime);
        }
      }
    ],
    options,
    {
      disabled: options.disabled,
      hotkeys: options.hotkeys,
      labels: options.labels
    }
  );
}

// src/operations/migrations.ts
function migrateEditorOperationLog(input, adapter, migrations = {}, seenVersions = /* @__PURE__ */ new Set()) {
  if (!isEditorRecord(input) || !isSerializedOperationLog(input, adapter.format)) {
    return input;
  }
  if (input.schemaVersion === adapter.schemaVersion) {
    return input;
  }
  const versionKey = String(input.schemaVersion);
  if (seenVersions.has(versionKey)) {
    throw new EditorMigrationError(
      `Migration cycle detected for ${adapter.format} operation log schema version ${versionKey}.`
    );
  }
  const migration = migrations[versionKey];
  if (!migration) {
    throw new EditorMigrationError(
      `Unsupported ${adapter.format} operation log schema version ${String(input.schemaVersion)}.`
    );
  }
  const migrated = migration(input, adapter);
  return migrateEditorOperationLog(
    migrated,
    adapter,
    migrations,
    /* @__PURE__ */ new Set([...seenVersions, versionKey])
  );
}
function isSerializedOperationLog(input, format) {
  return input.format === format && "schemaVersion" in input && "operations" in input;
}

// src/operations/log.ts
function serializeEditorOperationLog(operations, options) {
  const log = {
    format: options.format,
    operations: [...operations],
    schemaVersion: options.schemaVersion
  };
  if (options.exportedAt !== false) {
    log.exportedAt = options.exportedAt instanceof Date ? options.exportedAt.toISOString() : options.exportedAt ?? (/* @__PURE__ */ new Date()).toISOString();
  }
  if (options.metadata) {
    log.metadata = options.metadata;
  }
  return log;
}
function readEditorOperationLog(input, adapter, options = {}) {
  const migrated = migrateEditorOperationLog(input, adapter, options.migrations);
  const path = options.path ?? "";
  if (!isEditorRecord(migrated) || !isSerializedOperationLog2(migrated, adapter.format)) {
    throw new EditorJsonParseError([{ path, message: "Expected operation log envelope." }]);
  }
  const operations = Array.isArray(migrated.operations) ? migrated.operations : null;
  if (!operations) {
    throw new EditorJsonParseError([
      { path: joinOperationLogPath(path, "operations"), message: "Expected operations array." }
    ]);
  }
  const readOperations = [];
  const issues = [];
  for (const [index, operationInput] of operations.entries()) {
    const operationPath = `${joinOperationLogPath(path, "operations")}.${index}`;
    try {
      const operation = normalizeEditorOperationLogOperation(
        adapter.read(operationInput, operationPath),
        adapter
      );
      const operationIssues = adapter.validate?.(operation) ?? [];
      if (operationIssues.length > 0) {
        issues.push(...operationIssues);
      }
      readOperations.push(operation);
    } catch (error) {
      if (error instanceof EditorJsonParseError) {
        issues.push(...error.issues);
      } else {
        throw error;
      }
    }
  }
  if (issues.length > 0) {
    throw new EditorJsonParseError(issues);
  }
  return readOperations;
}
function normalizeEditorOperationLogOperation(operation, adapter) {
  return adapter.normalize ? adapter.normalize(operation) : operation;
}
function joinOperationLogPath(root, segment) {
  return root ? `${root}.${segment}` : segment;
}
function isSerializedOperationLog2(input, format) {
  return input.format === format && "schemaVersion" in input && "operations" in input;
}

export {
  createEditorOperationRuntime,
  replaceEditorOperationRuntimeCoreState,
  applyEditorOperation,
  applyEditorInteractionOperation,
  undoEditorOperationRuntime,
  redoEditorOperationRuntime,
  defaultEditorOperationRuntimeCommandHotkeys,
  defaultEditorOperationRuntimeCommandLabels,
  createEditorOperationRuntimeCommands,
  migrateEditorOperationLog,
  serializeEditorOperationLog,
  readEditorOperationLog
};
