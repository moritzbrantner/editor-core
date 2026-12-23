import {
  markEditorRuntimeSaved,
  resetEditorRuntime
} from "./chunk-PDFCKNYQ.js";
import {
  getEditorTelemetryErrorName
} from "./chunk-YM33N5R2.js";

// src/persistence/state.ts
function createEditorPersistenceState() {
  return {
    error: null,
    loadedAt: null,
    operation: null,
    savedAt: null,
    savedRevision: null,
    savingRevision: null,
    revisionToken: null,
    conflict: null,
    status: "idle"
  };
}
function createLoadedPersistenceState(options) {
  return {
    conflict: null,
    error: null,
    loadedAt: options.timestamp,
    operation: "load",
    revisionToken: options.revisionToken,
    savedAt: options.timestamp,
    savedRevision: options.revision,
    savingRevision: null,
    status: "loaded"
  };
}
function createLoadErrorPersistenceState(options) {
  return {
    conflict: null,
    error: options.error,
    loadedAt: null,
    operation: "load",
    revisionToken: options.revisionToken,
    savedAt: null,
    savedRevision: options.revision,
    savingRevision: null,
    status: "error"
  };
}
function createSkippedSavePersistenceState(options) {
  return {
    conflict: null,
    error: null,
    loadedAt: null,
    operation: null,
    revisionToken: options.revisionToken,
    savedAt: null,
    savedRevision: options.savedRevision,
    savingRevision: null,
    status: "idle"
  };
}
function createSavedPersistenceState(options) {
  return {
    conflict: null,
    error: null,
    loadedAt: null,
    operation: "save",
    revisionToken: options.revisionToken,
    savedAt: options.timestamp,
    savedRevision: options.revision,
    savingRevision: null,
    status: "saved"
  };
}
function createSaveErrorPersistenceState(options) {
  return {
    conflict: options.conflict,
    error: options.error,
    loadedAt: null,
    operation: "save",
    revisionToken: options.revisionToken,
    savedAt: null,
    savedRevision: options.savedRevision,
    savingRevision: null,
    status: "error"
  };
}
function clearEditorPersistenceConflict(persistence) {
  return {
    ...persistence,
    conflict: null,
    error: persistence.error === persistence.conflict ? null : persistence.error
  };
}

// src/persistence/types.ts
var EditorPersistenceConflictError = class extends Error {
  local;
  remote;
  constructor(message, options) {
    super(message);
    this.name = "EditorPersistenceConflictError";
    this.local = options.local;
    this.remote = options.remote;
  }
};

// src/persistence/events.ts
function emitRevisionTokenUpdated(options, revisionToken, revisionOptions) {
  if (!revisionOptions.emitRevisionToken) {
    return;
  }
  options.onEvent?.({ revisionToken, type: "revision-token-updated" });
}

// src/persistence/load.ts
var defaultEditorPersistenceClock = () => (/* @__PURE__ */ new Date()).toISOString();
async function loadEditorRuntimePersistence(runtime, storage, options = {}) {
  return loadEditorRuntimePersistenceCore(
    runtime,
    async () => {
      const document = await storage.load();
      return document === null ? null : { document, revisionToken: null };
    },
    options
  );
}
async function loadEditorRuntimeConflictPersistence(runtime, storage, options = {}) {
  return loadEditorRuntimePersistenceCore(
    runtime,
    async () => {
      const persisted = await storage.load();
      return persisted ? {
        document: persisted.document,
        revisionToken: persisted.revisionToken ?? null
      } : null;
    },
    options,
    { emitRevisionToken: true }
  );
}
async function loadEditorRuntimePersistenceCore(runtime, loadDocument, options, revisionOptions = {}) {
  const now = options.now ?? defaultEditorPersistenceClock;
  options.onEvent?.({ revision: runtime.revision, type: "load-start" });
  try {
    const persisted = await loadDocument();
    const document = persisted?.document ?? options.fallback ?? runtime.document;
    const loadedRuntime = resetEditorRuntime(runtime, document, {
      markSaved: true,
      selection: options.selection
    });
    const timestamp = now();
    const revisionToken = persisted?.revisionToken ?? null;
    options.onEvent?.({
      loadedAt: timestamp,
      revision: loadedRuntime.revision,
      type: "load-success"
    });
    emitRevisionTokenUpdated(options, revisionToken, revisionOptions);
    return {
      persistence: createLoadedPersistenceState({
        revision: loadedRuntime.revision,
        revisionToken,
        timestamp
      }),
      runtime: loadedRuntime
    };
  } catch (error) {
    options.onError?.(error, { operation: "load" });
    options.onEvent?.({ error, type: "load-error" });
    const document = options.fallback ?? runtime.document;
    const fallbackRuntime = resetEditorRuntime(runtime, document, {
      markSaved: true,
      selection: options.selection
    });
    return {
      persistence: createLoadErrorPersistenceState({
        error,
        revision: fallbackRuntime.revision,
        revisionToken: null
      }),
      runtime: fallbackRuntime
    };
  }
}

// src/persistence/save.ts
var defaultEditorPersistenceClock2 = () => (/* @__PURE__ */ new Date()).toISOString();
async function saveEditorRuntimePersistence(runtime, storage, options = {}) {
  return saveEditorRuntimePersistenceCore(
    runtime,
    async (snapshot) => {
      await storage.save(snapshot.document);
      return null;
    },
    options
  );
}
async function saveEditorRuntimeConflictPersistence(runtime, storage, options = {}) {
  return saveEditorRuntimePersistenceCore(
    runtime,
    async (snapshot, revisionToken) => {
      const savedDocument = await storage.save({
        document: snapshot.document,
        revisionToken
      });
      return savedDocument.revisionToken ?? null;
    },
    options,
    { emitRevisionToken: true, handleConflicts: true, revisionToken: options.revisionToken }
  );
}
async function saveEditorRuntimePersistenceCore(runtime, saveDocument, options, revisionOptions = {}) {
  const revision = runtime.revision;
  const now = options.now ?? defaultEditorPersistenceClock2;
  const revisionToken = revisionOptions.revisionToken ?? null;
  if (runtime.status === "clean" && !options.force) {
    options.onEvent?.({
      reason: "clean",
      revision,
      type: "save-skipped"
    });
    return {
      persistence: createSkippedSavePersistenceState({
        revisionToken,
        savedRevision: runtime.savedRevision
      }),
      revision,
      runtime,
      saved: false
    };
  }
  options.onEvent?.({ revision, type: "save-start" });
  try {
    const savedRevisionToken = await saveDocument(runtime, revisionToken);
    const savedRuntime = markEditorRuntimeSaved(runtime);
    const timestamp = now();
    options.onEvent?.({ revision, savedAt: timestamp, type: "save-success" });
    emitRevisionTokenUpdated(options, savedRevisionToken, revisionOptions);
    return {
      persistence: createSavedPersistenceState({
        revision,
        revisionToken: savedRevisionToken,
        timestamp
      }),
      revision,
      runtime: savedRuntime,
      saved: true
    };
  } catch (error) {
    if (revisionOptions.handleConflicts && error instanceof EditorPersistenceConflictError) {
      options.onError?.(error, { operation: "save", revision });
      options.onEvent?.({ error, revision, type: "save-conflict" });
      return {
        persistence: createSaveErrorPersistenceState({
          conflict: error,
          error,
          revisionToken,
          savedRevision: runtime.savedRevision
        }),
        revision,
        runtime,
        saved: false
      };
    }
    options.onError?.(error, { operation: "save", revision });
    options.onEvent?.({ error, revision, type: "save-error" });
    return {
      persistence: createSaveErrorPersistenceState({
        conflict: null,
        error,
        revisionToken,
        savedRevision: runtime.savedRevision
      }),
      revision,
      runtime,
      saved: false
    };
  }
}

// src/persistence/controller-adapters.ts
var basicPersistenceControllerAdapter = {
  load(runtime, options) {
    return loadEditorRuntimePersistence(
      runtime,
      options.storage,
      {
        now: options.now,
        onError: options.onError,
        onEvent: options.onEvent
      }
    );
  },
  save(runtime, options) {
    return saveEditorRuntimePersistence(
      runtime,
      options.storage,
      {
        force: options.force,
        now: options.now,
        onError: options.onError,
        onEvent: options.onEvent
      }
    );
  },
  prepareLoad(persistence) {
    return {
      ...persistence,
      error: null,
      operation: "load",
      savingRevision: null,
      status: "loading"
    };
  },
  prepareSave(persistence) {
    return {
      ...persistence,
      error: null
    };
  }
};
var conflictPersistenceControllerAdapter = {
  load(runtime, options) {
    return loadEditorRuntimeConflictPersistence(
      runtime,
      options.storage,
      {
        now: options.now,
        onError: options.onError,
        onEvent: options.onEvent
      }
    );
  },
  save(runtime, options) {
    return saveEditorRuntimeConflictPersistence(
      runtime,
      options.storage,
      {
        force: options.force,
        now: options.now,
        onError: options.onError,
        onEvent: options.onEvent,
        revisionToken: options.getPersistence().revisionToken
      }
    );
  },
  prepareLoad(persistence) {
    return {
      ...persistence,
      conflict: null,
      error: null,
      operation: "load",
      savingRevision: null,
      status: "loading"
    };
  },
  prepareSave(persistence) {
    return {
      ...persistence,
      conflict: null,
      error: null
    };
  }
};

// src/persistence/controller-state.ts
function createEditorPersistenceControllerState() {
  return {
    autosaveRevision: null,
    autosaveTimer: null,
    disposed: false,
    failedSaveRevision: null,
    loadsInFlight: 0,
    pendingSaveAfterInFlight: false,
    resolveRetryDelay: null,
    retryTimer: null,
    saveInFlightRevision: null,
    skippedLatestSaveRevision: null
  };
}
function isEditorPersistenceControllerDisposed(state) {
  return state.disposed;
}
function beginEditorPersistenceSave(state, revision) {
  state.saveInFlightRevision = revision;
}
function finishEditorPersistenceSave(state, options) {
  state.failedSaveRevision = options.failed ? options.revision : null;
  state.saveInFlightRevision = null;
}
function consumeSkippedLatestSaveRevision(state, revision) {
  if (state.skippedLatestSaveRevision === revision) {
    state.skippedLatestSaveRevision = null;
  }
}
function shouldSkipEditorPersistenceLoad(state) {
  return state.disposed || state.saveInFlightRevision !== null;
}
function reduceEditorPersistenceRuntimeChanged(state, input) {
  if (state.disposed) {
    return { type: "none" };
  }
  if (!input.autosave.enabled || input.runtime.status !== "dirty") {
    return { type: "clear-autosave" };
  }
  if (state.saveInFlightRevision !== null) {
    if (input.runtime.revision === state.saveInFlightRevision) {
      return { type: "none" };
    }
    if (input.autosave.saveLatest) {
      if (state.pendingSaveAfterInFlight) {
        return { type: "none" };
      }
      state.pendingSaveAfterInFlight = true;
      return { revision: input.runtime.revision, type: "emit-save-skipped" };
    }
    state.skippedLatestSaveRevision = input.runtime.revision;
    return { type: "none" };
  }
  if (state.skippedLatestSaveRevision === input.runtime.revision) {
    return { type: "none" };
  }
  if (input.persistence.status === "error" && state.failedSaveRevision === input.runtime.revision) {
    return { type: "none" };
  }
  if (state.autosaveRevision === input.runtime.revision && state.autosaveTimer !== null) {
    return { type: "none" };
  }
  return {
    delayMs: input.autosave.delayMs,
    revision: input.runtime.revision,
    type: "schedule-autosave"
  };
}
function shouldRunPendingLatestSave(state, autosave) {
  return state.pendingSaveAfterInFlight && autosave.enabled && autosave.saveLatest;
}
function consumePendingLatestSave(state) {
  state.pendingSaveAfterInFlight = false;
}
function shouldStopEditorPersistenceAutosaveRetry(state, input) {
  return state.disposed || input.saved || input.currentRevision !== input.targetRevision || state.failedSaveRevision !== input.targetRevision || input.attemptsUsed >= input.retryAttempts;
}
function scheduleEditorPersistenceAutosave(state, input) {
  clearEditorPersistenceAutosave(state, input.scheduler);
  state.autosaveRevision = input.revision;
  state.autosaveTimer = input.scheduler.setTimeout(() => {
    state.autosaveTimer = null;
    state.autosaveRevision = null;
    input.callback();
  }, input.delayMs);
}
function clearEditorPersistenceAutosave(state, scheduler) {
  if (state.autosaveTimer === null) {
    return;
  }
  scheduler.clearTimeout(state.autosaveTimer);
  state.autosaveTimer = null;
  state.autosaveRevision = null;
}
function waitForEditorPersistenceRetryDelay(state, input) {
  return new Promise((resolve) => {
    state.resolveRetryDelay = resolve;
    state.retryTimer = input.scheduler.setTimeout(() => {
      state.retryTimer = null;
      state.resolveRetryDelay = null;
      resolve();
    }, input.delayMs);
  });
}
function clearEditorPersistenceRetry(state, scheduler) {
  if (state.retryTimer === null) {
    return;
  }
  scheduler.clearTimeout(state.retryTimer);
  state.retryTimer = null;
}
function disposeEditorPersistenceControllerState(state, scheduler) {
  state.disposed = true;
  clearEditorPersistenceAutosave(state, scheduler);
  clearEditorPersistenceRetry(state, scheduler);
  state.resolveRetryDelay?.();
  state.resolveRetryDelay = null;
}

// src/persistence/controller-types.ts
var defaultEditorRuntimeAutosaveDelayMs = 750;
var defaultEditorRuntimeAutosaveRetryDelayMs = 1500;
function normalizeEditorAutosaveOptions(autosave) {
  if (autosave === false) {
    return {
      delayMs: defaultEditorRuntimeAutosaveDelayMs,
      enabled: false,
      retryAttempts: 0,
      retryDelayMs: defaultEditorRuntimeAutosaveRetryDelayMs,
      saveLatest: true
    };
  }
  if (autosave === true || autosave === void 0) {
    return {
      delayMs: defaultEditorRuntimeAutosaveDelayMs,
      enabled: true,
      retryAttempts: 0,
      retryDelayMs: defaultEditorRuntimeAutosaveRetryDelayMs,
      saveLatest: true
    };
  }
  return {
    delayMs: autosave.delayMs ?? defaultEditorRuntimeAutosaveDelayMs,
    enabled: true,
    retryAttempts: Math.max(0, Math.trunc(autosave.retry?.attempts ?? 0)),
    retryDelayMs: autosave.retry?.delayMs ?? defaultEditorRuntimeAutosaveRetryDelayMs,
    saveLatest: autosave.saveLatest ?? true
  };
}

// src/persistence/controller-telemetry.ts
function observePersistenceTelemetry(telemetry, onEvent, trigger) {
  if (!telemetry) {
    return onEvent;
  }
  const correlationId = telemetry.correlationId();
  let startedAt = telemetry.now();
  let loadRevision = 0;
  const options = () => ({ correlationId, durationMs: telemetry.now() - startedAt });
  const report = (event) => {
    switch (event.type) {
      case "load-start":
        loadRevision = event.revision;
        startedAt = telemetry.now();
        return;
      case "save-start":
        startedAt = telemetry.now();
        return;
      case "load-success":
        telemetry.emit(
          "persistence.load",
          { revision: event.revision, status: "loaded" },
          options()
        );
        return;
      case "load-error":
        telemetry.emit(
          "persistence.load",
          {
            errorName: getEditorTelemetryErrorName(event.error),
            revision: loadRevision,
            status: "failed"
          },
          options()
        );
        return;
      case "save-success":
        telemetry.emit(
          "persistence.save",
          { revision: event.revision, status: "saved", trigger },
          options()
        );
        return;
      case "save-error":
      case "save-conflict":
        telemetry.emit(
          "persistence.save",
          {
            errorName: getEditorTelemetryErrorName(event.error),
            revision: event.revision,
            status: event.type === "save-error" ? "failed" : "conflict",
            trigger
          },
          options()
        );
        return;
      case "save-skipped":
        telemetry.emit(
          "persistence.save",
          { reason: event.reason, revision: event.revision, status: "skipped", trigger },
          options()
        );
        return;
      case "revision-token-updated":
        return;
    }
  };
  return (event) => {
    report(event);
    onEvent?.(event);
  };
}

// src/persistence/controller.ts
function createEditorRuntimePersistenceController(options) {
  return createEditorRuntimePersistenceControllerCore(
    options,
    basicPersistenceControllerAdapter
  );
}
function createEditorRuntimeConflictPersistenceController(options) {
  return createEditorRuntimePersistenceControllerCore(
    options,
    conflictPersistenceControllerAdapter
  );
}
function createEditorRuntimePersistenceControllerCore(initialOptions, adapter) {
  let options = initialOptions;
  const state = createEditorPersistenceControllerState();
  const controller = {
    async load() {
      if (shouldSkipEditorPersistenceLoad(state)) {
        return;
      }
      options.setPersistence((previous) => adapter.prepareLoad(previous));
      const onEvent = observePersistenceTelemetry(options.telemetry, options.onEvent, "manual");
      state.loadsInFlight += 1;
      const result = await adapter.load(options.getRuntime(), { ...options, onEvent }).finally(() => {
        state.loadsInFlight -= 1;
      });
      if (isEditorPersistenceControllerDisposed(state)) {
        return;
      }
      options.setRuntime(result.runtime);
      options.setPersistence(result.persistence);
    },
    save(saveOptions = {}) {
      return saveRuntime(saveOptions, "manual");
    },
    notifyRuntimeChanged() {
      if (isEditorPersistenceControllerDisposed(state)) {
        return;
      }
      const autosave = normalizeEditorAutosaveOptions(options.autosave);
      const runtime = options.getRuntime();
      const result = reduceEditorPersistenceRuntimeChanged(state, {
        autosave,
        persistence: options.getPersistence(),
        runtime
      });
      if (result.type === "none") {
        return;
      }
      if (result.type === "clear-autosave") {
        clearEditorPersistenceAutosave(state, getScheduler(options));
        return;
      }
      if (result.type === "emit-save-skipped") {
        observePersistenceTelemetry(
          options.telemetry,
          options.onEvent,
          "autosave"
        )?.({
          reason: "in-flight",
          revision: result.revision,
          type: "save-skipped"
        });
        return;
      }
      scheduleEditorPersistenceAutosave(state, {
        callback: () => {
          void saveWithAutosaveRetry(autosave);
        },
        delayMs: result.delayMs,
        revision: result.revision,
        scheduler: getScheduler(options)
      });
    },
    cancelAutosave() {
      clearEditorPersistenceAutosave(state, getScheduler(options));
    },
    updateOptions(nextOptions) {
      options = {
        ...options,
        ...nextOptions
      };
    },
    dispose() {
      disposeEditorPersistenceControllerState(state, getScheduler(options));
    }
  };
  async function saveRuntime(saveOptions, trigger) {
    if (isEditorPersistenceControllerDisposed(state)) {
      return false;
    }
    const onEvent = observePersistenceTelemetry(options.telemetry, options.onEvent, trigger);
    const adapterOptions = { ...options, force: saveOptions.force, onEvent };
    const snapshot = options.getRuntime();
    const canSave = options.canSave ?? (() => true);
    consumeSkippedLatestSaveRevision(state, snapshot.revision);
    if (state.saveInFlightRevision !== null || state.loadsInFlight > 0) {
      onEvent?.({
        reason: "in-flight",
        revision: snapshot.revision,
        type: "save-skipped"
      });
      return false;
    }
    if (!canSave(snapshot)) {
      onEvent?.({
        reason: "blocked",
        revision: snapshot.revision,
        type: "save-skipped"
      });
      return false;
    }
    if (snapshot.status === "clean" && !saveOptions.force) {
      const result2 = await adapter.save(snapshot, adapterOptions);
      if (!isEditorPersistenceControllerDisposed(state)) {
        options.setPersistence(result2.persistence);
      }
      return result2.saved;
    }
    beginEditorPersistenceSave(state, snapshot.revision);
    options.setPersistence(
      (previous) => adapter.prepareSave({
        ...previous,
        operation: "save",
        savingRevision: snapshot.revision,
        status: "saving"
      })
    );
    const result = await adapter.save(snapshot, adapterOptions);
    finishEditorPersistenceSave(state, {
      failed: result.persistence.status === "error",
      revision: result.revision
    });
    if (isEditorPersistenceControllerDisposed(state)) {
      return result.saved;
    }
    if (result.saved) {
      options.setRuntime(
        (current) => current.revision === result.revision ? markEditorRuntimeSaved(current) : current
      );
    }
    options.setPersistence(result.persistence);
    const autosave = normalizeEditorAutosaveOptions(options.autosave);
    if (shouldRunPendingLatestSave(state, autosave)) {
      consumePendingLatestSave(state);
      controller.notifyRuntimeChanged();
    }
    return result.saved;
  }
  async function saveWithAutosaveRetry(autosave) {
    const revision = options.getRuntime().revision;
    let attemptsUsed = 0;
    while (true) {
      if (isEditorPersistenceControllerDisposed(state)) {
        return;
      }
      const saved = await saveRuntime({}, "autosave");
      if (shouldStopEditorPersistenceAutosaveRetry(state, {
        attemptsUsed,
        currentRevision: options.getRuntime().revision,
        retryAttempts: autosave.retryAttempts,
        saved,
        targetRevision: revision
      })) {
        return;
      }
      attemptsUsed += 1;
      await waitForEditorPersistenceRetryDelay(state, {
        delayMs: autosave.retryDelayMs,
        scheduler: getScheduler(options)
      });
    }
  }
  return controller;
}
function getScheduler(options) {
  return options.scheduler ?? defaultEditorPersistenceScheduler;
}
var defaultEditorPersistenceScheduler = {
  clearTimeout(timer) {
    globalThis.clearTimeout(timer);
  },
  setTimeout(callback, delayMs) {
    return globalThis.setTimeout(callback, delayMs);
  }
};

export {
  createEditorPersistenceState,
  clearEditorPersistenceConflict,
  EditorPersistenceConflictError,
  loadEditorRuntimePersistence,
  loadEditorRuntimeConflictPersistence,
  saveEditorRuntimePersistence,
  saveEditorRuntimeConflictPersistence,
  normalizeEditorAutosaveOptions,
  createEditorRuntimePersistenceController,
  createEditorRuntimeConflictPersistenceController
};
