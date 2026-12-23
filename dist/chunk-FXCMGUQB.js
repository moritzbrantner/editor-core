import {
  resolveEditorAspects
} from "./chunk-AP3M3U3K.js";
import {
  createEditorCommands
} from "./chunk-ZY4DYO6Z.js";
import {
  countEditorTelemetryIssues
} from "./chunk-YM33N5R2.js";
import {
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  redoEditorSnapshotHistory,
  resetEditorSnapshotHistory,
  undoEditorSnapshotHistory
} from "./chunk-JKPQFWDB.js";

// src/runtime/validation.ts
function validateRuntimeDocument(document, options, revision) {
  if (!options.validate) {
    return [];
  }
  const { telemetry } = options;
  const startedAt = telemetry?.now();
  const issues = options.validate(document);
  if (telemetry && startedAt !== void 0) {
    telemetry.emit(
      "validation.summary",
      { ...countEditorTelemetryIssues(issues), revision },
      { durationMs: telemetry.now() - startedAt }
    );
  }
  return issues;
}

// src/runtime/state-internals.ts
var editorRuntimeOptionsByState = /* @__PURE__ */ new WeakMap();
var noEditorRuntimeAspects = [];
function rebuildEditorRuntimeState(state, next) {
  const runtimeOptions = getRuntimeStateOptions(state);
  return withRuntimeFlags(
    {
      aspectSnapshot: resolveRuntimeAspects(
        next.history.present,
        runtimeOptions,
        next.revision,
        next.origin,
        state.aspectSnapshot
      ),
      history: next.history,
      document: next.history.present,
      issues: validateRuntimeDocument(next.history.present, runtimeOptions, next.revision),
      origin: next.origin,
      revision: next.revision,
      savedRevision: next.savedRevision,
      selection: next.selection
    },
    runtimeOptions
  );
}
function toRuntimeStateOptions(options) {
  return {
    aspects: options.aspects,
    history: options.history,
    origin: options.origin,
    validate: options.validate,
    telemetry: options.telemetry
  };
}
function resolveRuntimeAspects(document, options, revision, origin, previous) {
  return resolveEditorAspects(document, options.aspects ?? noEditorRuntimeAspects, {
    origin,
    previous,
    revision
  });
}
function runtimeDocumentsEqual(left, right, options) {
  return (options.history?.equals ?? Object.is)(left, right);
}
function withRuntimeFlags(state, options) {
  const status = state.revision === state.savedRevision ? "clean" : "dirty";
  const runtime = {
    ...state,
    canRedo: state.history.canRedo,
    canUndo: state.history.canUndo,
    status
  };
  editorRuntimeOptionsByState.set(runtime, options);
  return runtime;
}
function getRuntimeStateOptions(state) {
  const options = editorRuntimeOptionsByState.get(state);
  if (!options) {
    throw new Error("Editor runtime state must be created by createEditorRuntime.");
  }
  return options;
}

// src/runtime/state.ts
function createEditorRuntime(options) {
  const history = createEditorSnapshotHistory(options.initialDocument, options.history);
  const runtimeOptions = toRuntimeStateOptions(options);
  const aspectSnapshot = resolveRuntimeAspects(history.present, runtimeOptions, 0, options.origin);
  return withRuntimeFlags(
    {
      aspectSnapshot,
      history,
      document: history.present,
      issues: validateRuntimeDocument(history.present, runtimeOptions, 0),
      origin: options.origin,
      revision: 0,
      savedRevision: 0,
      selection: options.initialSelection ?? null
    },
    runtimeOptions
  );
}
function commitEditorRuntime(state, update, options = {}) {
  const runtimeOptions = getRuntimeStateOptions(state);
  const document = resolveRuntimeUpdate(state, update);
  const history = commitEditorSnapshotHistory(state.history, document, runtimeOptions.history);
  const documentChanged = history.present !== state.history.present || history.past !== state.history.past || history.future !== state.history.future;
  const selection = options.selection !== void 0 ? options.selection : state.selection;
  const selectionChanged = selection !== state.selection;
  if (!documentChanged && !selectionChanged) {
    return withRuntimeFlags(
      {
        ...state,
        history,
        origin: options.origin ?? state.origin,
        savedRevision: options.markSaved ? state.revision : state.savedRevision
      },
      runtimeOptions
    );
  }
  const revision = documentChanged ? state.revision + 1 : state.revision;
  const savedRevision = options.markSaved ? revision : state.savedRevision;
  return rebuildEditorRuntimeState(state, {
    history,
    origin: options.origin ?? state.origin,
    revision,
    savedRevision,
    selection
  });
}
function undoEditorRuntime(state, options = {}) {
  const runtimeOptions = getRuntimeStateOptions(state);
  const history = undoEditorSnapshotHistory(state.history, runtimeOptions.history);
  if (history.present === state.history.present) {
    return withRuntimeFlags(
      {
        ...state,
        history,
        origin: options.origin ?? state.origin
      },
      runtimeOptions
    );
  }
  return rebuildEditorRuntimeState(state, {
    history,
    origin: options.origin ?? state.origin,
    revision: state.revision + 1,
    savedRevision: state.savedRevision,
    selection: state.selection
  });
}
function redoEditorRuntime(state, options = {}) {
  const runtimeOptions = getRuntimeStateOptions(state);
  const history = redoEditorSnapshotHistory(state.history, runtimeOptions.history);
  if (history.present === state.history.present) {
    return withRuntimeFlags(
      {
        ...state,
        history,
        origin: options.origin ?? state.origin
      },
      runtimeOptions
    );
  }
  return rebuildEditorRuntimeState(state, {
    history,
    origin: options.origin ?? state.origin,
    revision: state.revision + 1,
    savedRevision: state.savedRevision,
    selection: state.selection
  });
}
function resetEditorRuntime(state, document, options = {}) {
  const runtimeOptions = getRuntimeStateOptions(state);
  const history = resetEditorSnapshotHistory(document, runtimeOptions.history);
  const documentChanged = !runtimeDocumentsEqual(
    state.history.present,
    history.present,
    runtimeOptions
  );
  const selection = options.selection !== void 0 ? options.selection : state.selection;
  const revision = documentChanged ? state.revision + 1 : state.revision;
  const savedRevision = options.markSaved ? revision : state.savedRevision;
  return rebuildEditorRuntimeState(state, {
    history,
    origin: options.origin ?? state.origin,
    revision,
    savedRevision,
    selection
  });
}
function markEditorRuntimeSaved(state) {
  const runtimeOptions = getRuntimeStateOptions(state);
  return withRuntimeFlags(
    {
      ...state,
      savedRevision: state.revision
    },
    runtimeOptions
  );
}
function setEditorRuntimeSelection(state, selection) {
  const runtimeOptions = getRuntimeStateOptions(state);
  return withRuntimeFlags(
    {
      ...state,
      selection
    },
    runtimeOptions
  );
}
function validateEditorRuntime(state) {
  const runtimeOptions = getRuntimeStateOptions(state);
  return withRuntimeFlags(
    {
      ...state,
      issues: validateRuntimeDocument(state.document, runtimeOptions, state.revision)
    },
    runtimeOptions
  );
}
function resolveRuntimeUpdate(state, update) {
  if (typeof update === "function") {
    return update({
      document: state.document,
      revision: state.revision,
      selection: state.selection
    });
  }
  return update;
}

// src/runtime/commands.ts
var defaultEditorRuntimeCommandHotkeys = {
  redo: ["Mod+Shift+Z"],
  reset: ["Mod+Backspace"],
  save: ["Mod+Alt+S"],
  undo: ["Mod+Z"]
};
var defaultEditorRuntimeCommandLabels = {
  redo: "Redo",
  reset: "Reset",
  save: "Save",
  undo: "Undo"
};
var defaultEditorDocumentIoCommandHotkeys = {
  export: ["Mod+Shift+S"],
  import: ["Mod+O"],
  save: ["Mod+Alt+S"]
};
var defaultEditorDocumentIoCommandLabels = {
  export: "Export JSON",
  import: "Import JSON",
  save: "Save"
};
var defaultEditorRuntimeCommandOrder = [
  "undo",
  "redo",
  "reset",
  "save"
];
var defaultEditorDocumentIoCommandOrder = [
  "save",
  "import",
  "export"
];
function createEditorRuntimeCommands(options) {
  return createEditorCommands(
    [
      {
        disabled: (context) => !context.runtime.canUndo,
        hotkeys: defaultEditorRuntimeCommandHotkeys.undo,
        id: "undo",
        label: defaultEditorRuntimeCommandLabels.undo,
        run: (context) => {
          context.setRuntime(undoEditorRuntime);
        }
      },
      {
        disabled: (context) => !context.runtime.canRedo,
        hotkeys: defaultEditorRuntimeCommandHotkeys.redo,
        id: "redo",
        label: defaultEditorRuntimeCommandLabels.redo,
        run: (context) => {
          context.setRuntime(redoEditorRuntime);
        }
      },
      {
        hotkeys: defaultEditorRuntimeCommandHotkeys.reset,
        id: "reset",
        label: defaultEditorRuntimeCommandLabels.reset,
        run: (context) => {
          context.setRuntime(
            (runtime) => resetEditorRuntime(runtime, context.getResetDocument(), { markSaved: true })
          );
        }
      },
      {
        disabled: (context) => context.runtime.status === "clean",
        hotkeys: defaultEditorRuntimeCommandHotkeys.save,
        id: "save",
        label: defaultEditorRuntimeCommandLabels.save,
        run: async (context) => {
          if (context.onSave) {
            await context.onSave(context.runtime);
          }
          context.setRuntime(markEditorRuntimeSaved);
        }
      }
    ],
    options,
    {
      disabled: options.disabled,
      hotkeys: options.hotkeys,
      include: options.include ?? defaultEditorRuntimeCommandOrder,
      labels: options.labels
    }
  );
}
function createEditorDocumentIoCommands(options) {
  return createEditorCommands(
    [
      {
        disabled: (context) => context.save?.disabled ?? context.runtime.status === "clean",
        hotkeys: defaultEditorDocumentIoCommandHotkeys.save,
        id: "save",
        label: defaultEditorDocumentIoCommandLabels.save,
        run: async (context) => {
          await context.save?.run(context.runtime);
        }
      },
      {
        disabled: (context) => context.import?.disabled === true,
        hotkeys: defaultEditorDocumentIoCommandHotkeys.import,
        id: "import",
        label: defaultEditorDocumentIoCommandLabels.import,
        run: async (context) => {
          await context.import?.run();
        }
      },
      {
        disabled: (context) => context.export?.disabled === true,
        hotkeys: defaultEditorDocumentIoCommandHotkeys.export,
        id: "export",
        label: defaultEditorDocumentIoCommandLabels.export,
        run: async (context) => {
          await context.export?.run(context.runtime);
        }
      }
    ],
    options,
    {
      hotkeys: options.hotkeys,
      include: options.include ?? defaultEditorDocumentIoCommandOrder,
      labels: options.labels
    }
  );
}

export {
  createEditorRuntime,
  commitEditorRuntime,
  undoEditorRuntime,
  redoEditorRuntime,
  resetEditorRuntime,
  markEditorRuntimeSaved,
  setEditorRuntimeSelection,
  validateEditorRuntime,
  defaultEditorRuntimeCommandHotkeys,
  defaultEditorRuntimeCommandLabels,
  defaultEditorDocumentIoCommandHotkeys,
  defaultEditorDocumentIoCommandLabels,
  createEditorRuntimeCommands,
  createEditorDocumentIoCommands
};
