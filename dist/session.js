import {
  EditorPersistenceConflictError,
  createEditorPersistenceState,
  createEditorRuntimeConflictPersistenceController
} from "./chunk-AJ2R25AF.js";
import {
  commitEditorRuntime
} from "./chunk-FXCMGUQB.js";
import "./chunk-AP3M3U3K.js";
import "./chunk-ZY4DYO6Z.js";
import "./chunk-YM33N5R2.js";
import "./chunk-JKPQFWDB.js";
import "./chunk-UY47UHEH.js";

// src/session/errors.ts
var EditorSessionError = class extends Error {
  kind;
  cause;
  constructor(kind, message, options = {}) {
    super(message);
    this.name = "EditorSessionError";
    this.kind = kind;
    this.cause = options.cause;
  }
};
var quotaErrorNames = /* @__PURE__ */ new Set(["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"]);
var permissionErrorNames = /* @__PURE__ */ new Set(["SecurityError", "NotAllowedError", "InvalidAccessError"]);
function toEditorSessionError(error, fallbackKind = "storage") {
  if (error instanceof EditorSessionError) {
    return error;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof EditorPersistenceConflictError) {
    return new EditorSessionError("conflict", message, { cause: error });
  }
  const name = typeof error === "object" && error !== null ? error.name : "";
  if (typeof name === "string" && quotaErrorNames.has(name)) {
    return new EditorSessionError("quota", message, { cause: error });
  }
  if (typeof name === "string" && permissionErrorNames.has(name)) {
    return new EditorSessionError("permission", message, { cause: error });
  }
  return new EditorSessionError(fallbackKind, message, { cause: error });
}

// src/session/store.ts
function nextEditorSessionRevision(slot, current, expectedRevision) {
  if (expectedRevision !== void 0 && (current?.revision ?? null) !== expectedRevision) {
    throw new EditorSessionError(
      "conflict",
      `Stale write to "${slot}": expected revision ${String(expectedRevision)}, found ${String(current?.revision ?? null)}.`
    );
  }
  return (current?.revision ?? 0) + 1;
}
function createMemoryEditorSessionStore() {
  const records = /* @__PURE__ */ new Map();
  return {
    async read(slot) {
      return records.get(slot) ?? null;
    },
    async write(slot, value, expectedRevision) {
      const revision = nextEditorSessionRevision(slot, records.get(slot) ?? null, expectedRevision);
      records.set(slot, { revision, value });
      return revision;
    },
    async remove(slot) {
      records.delete(slot);
    }
  };
}

// src/session/browser-stores.ts
function createLocalStorageEditorSessionStore(options) {
  const storage = () => {
    try {
      const resolved = options.storage ?? globalThis.localStorage;
      if (!resolved) {
        throw new EditorSessionError("permission", "localStorage is not available.");
      }
      return resolved;
    } catch (error) {
      throw toEditorSessionError(error, "permission");
    }
  };
  const itemKey = (slot) => `${options.key}:${slot}`;
  const readRecord = (slot) => {
    const raw = storage().getItem(itemKey(slot));
    return raw === null ? null : JSON.parse(raw);
  };
  return {
    async read(slot) {
      try {
        return readRecord(slot);
      } catch (error) {
        throw toEditorSessionError(error);
      }
    },
    async write(slot, value, expectedRevision) {
      try {
        const revision = nextEditorSessionRevision(slot, readRecord(slot), expectedRevision);
        storage().setItem(itemKey(slot), JSON.stringify({ revision, value }));
        return revision;
      } catch (error) {
        throw toEditorSessionError(error);
      }
    },
    async remove(slot) {
      try {
        storage().removeItem(itemKey(slot));
      } catch (error) {
        throw toEditorSessionError(error);
      }
    }
  };
}
function createIndexedDbEditorSessionStore(options) {
  const storeName = options.storeName ?? "editor-session";
  let database = null;
  const open = () => {
    database ??= new Promise((resolve, reject) => {
      const factory = options.indexedDB ?? globalThis.indexedDB;
      if (!factory) {
        reject(new EditorSessionError("permission", "IndexedDB is not available."));
        return;
      }
      const request = factory.open(options.databaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(storeName);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      database = null;
      throw error;
    });
    return database;
  };
  const run = async (mode, operation) => {
    try {
      const db = await open();
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        let result;
        let failure = null;
        const fail = (error) => {
          failure = error;
          transaction.abort();
        };
        transaction.oncomplete = () => resolve(result);
        transaction.onabort = () => reject(failure ?? transaction.error);
        try {
          operation(
            transaction.objectStore(storeName),
            (value) => {
              result = value;
            },
            fail
          );
        } catch (error) {
          fail(error);
        }
      });
    } catch (error) {
      throw toEditorSessionError(error);
    }
  };
  return {
    read(slot) {
      return run("readonly", (store, done) => {
        const request = store.get(slot);
        request.onsuccess = () => done(request.result ?? null);
      });
    },
    write(slot, value, expectedRevision) {
      return run("readwrite", (store, done, fail) => {
        const request = store.get(slot);
        request.onsuccess = () => {
          try {
            const current = request.result ?? null;
            const revision = nextEditorSessionRevision(slot, current, expectedRevision);
            store.put({ revision, value }, slot);
            done(revision);
          } catch (error) {
            fail(error);
          }
        };
      });
    },
    remove(slot) {
      return run("readwrite", (store, done) => {
        store.delete(slot);
        done(void 0);
      });
    }
  };
}

// src/session/codec.ts
function encodeEditorSessionPayload(codec, document) {
  try {
    const encoded = JSON.stringify(codec.serialize ? codec.serialize(document) : document);
    if (encoded === void 0) {
      throw new EditorSessionError("serialization", "The document serialized to nothing.");
    }
    return encoded;
  } catch (error) {
    throw toEditorSessionError(error, "serialization");
  }
}
function decodeEditorSessionPayload(codec, value) {
  let payload = attempt(() => JSON.parse(value), "serialization");
  if (codec.migrate) {
    const migrate = codec.migrate;
    payload = attempt(() => migrate(payload), "migration");
  }
  return attempt(() => codec.parse(payload), "validation");
}
function attempt(run, kind) {
  try {
    return run();
  } catch (error) {
    throw toEditorSessionError(error, kind);
  }
}

// src/session/session.ts
function createEditorSession(options) {
  const { codec, store } = options;
  const fallbackDocument = options.runtime.document;
  const listeners = /* @__PURE__ */ new Set();
  let state = {
    persistence: createEditorPersistenceState(),
    recovery: null,
    runtime: options.runtime,
    storeError: null
  };
  let snapshot = deriveEditorSessionState(state);
  const setState = (patch) => {
    state = { ...state, ...patch };
    snapshot = deriveEditorSessionState(state);
    for (const listener of listeners) {
      listener();
    }
  };
  const { telemetry } = options;
  const decode = (value, slot) => decodeEditorSessionPayload(observeEditorSessionMigration(codec, telemetry, slot), value);
  const tryDecode = (value, slot) => {
    try {
      return value === void 0 ? null : decode(value, slot);
    } catch {
      return null;
    }
  };
  const maintain = async (task) => {
    try {
      await task();
    } catch (error) {
      setState({ storeError: toEditorSessionError(error) });
    }
  };
  const reportRecovery = (status, recovery) => telemetry?.emit("session.recovery", {
    kind: recovery.kind,
    status,
    ...recovery.kind === "corrupt" ? { errorKind: recovery.error.kind } : {}
  });
  const quarantine = async (payload, error) => {
    await store.write("quarantine", payload);
    return { error: toEditorSessionError(error), kind: "corrupt", payload };
  };
  let journaledDocument = null;
  const removeJournal = () => {
    journaledDocument = null;
    return store.remove("journal");
  };
  const storage = {
    async load() {
      const record = await store.read("document");
      let recovery = null;
      let document = null;
      if (record) {
        try {
          document = decode(record.value, "document");
        } catch (error) {
          recovery = await quarantine(record.value, error);
          document = tryDecode((await store.read("snapshot"))?.value, "snapshot");
        }
      }
      const journal = recovery ? null : await store.read("journal");
      if (journal) {
        try {
          recovery = { document: decode(journal.value, "journal"), kind: "unsaved" };
        } catch (error) {
          recovery = await quarantine(journal.value, error);
        }
      }
      if (recovery) {
        reportRecovery("found", recovery);
      }
      setState({ recovery, storeError: null });
      return record ? { document: document ?? fallbackDocument, revisionToken: record.revision } : null;
    },
    async save(value) {
      const payload = encodeEditorSessionPayload(codec, value.document);
      let revision;
      try {
        revision = await store.write("document", payload, toStoreRevision(value.revisionToken));
      } catch (error) {
        const sessionError = toEditorSessionError(error);
        if (sessionError.kind !== "conflict") {
          throw sessionError;
        }
        const remote = await store.read("document").catch(() => null);
        const remoteDocument = tryDecode(remote?.value, "document");
        throw new EditorPersistenceConflictError(sessionError.message, {
          local: value,
          ...remote && remoteDocument !== null ? { remote: { document: remoteDocument, revisionToken: remote.revision } } : {}
        });
      }
      await maintain(async () => {
        await store.write("snapshot", payload);
        if (state.runtime.document === value.document && state.recovery?.kind !== "unsaved") {
          await removeJournal();
        }
      });
      return { document: value.document, revisionToken: revision };
    }
  };
  const controller = createEditorRuntimeConflictPersistenceController({
    autosave: options.autosave,
    getPersistence: () => state.persistence,
    getRuntime: () => state.runtime,
    ...options.now ? { now: options.now } : {},
    ...options.scheduler ? { scheduler: options.scheduler } : {},
    ...telemetry ? { telemetry } : {},
    setPersistence: (updater) => setState({
      persistence: typeof updater === "function" ? updater(state.persistence) : updater
    }),
    setRuntime: (updater) => setState({ runtime: typeof updater === "function" ? updater(state.runtime) : updater }),
    storage
  });
  const changed = () => {
    controller.notifyRuntimeChanged();
    const { document, status } = state.runtime;
    if (options.journal && state.recovery === null && status === "dirty" && document !== journaledDocument) {
      journaledDocument = document;
      void maintain(async () => {
        try {
          await store.write("journal", encodeEditorSessionPayload(codec, document));
        } catch (error) {
          journaledDocument = null;
          throw error;
        }
      });
    }
  };
  return {
    getState: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load: () => controller.load(),
    update(updater) {
      const runtime = typeof updater === "function" ? updater(state.runtime) : updater;
      if (runtime === state.runtime) {
        return;
      }
      setState({ runtime });
      changed();
    },
    flush() {
      controller.cancelAutosave();
      return controller.save();
    },
    cancelAutosave: () => controller.cancelAutosave(),
    restoreRecovery() {
      const { recovery } = state;
      if (recovery?.kind !== "unsaved") {
        return;
      }
      setState({ recovery: null, runtime: commitEditorRuntime(state.runtime, recovery.document) });
      reportRecovery("restored", recovery);
      changed();
    },
    async discardRecovery() {
      if (state.recovery) {
        reportRecovery("discarded", state.recovery);
      }
      await maintain(async () => {
        await removeJournal();
        await store.remove("quarantine");
      });
      setState({ recovery: null });
    },
    dispose() {
      controller.dispose();
      listeners.clear();
    }
  };
}
function deriveEditorSessionState(state) {
  const { persistence, recovery, runtime } = state;
  const failure = persistence.conflict ?? persistence.error;
  return {
    error: failure ? toEditorSessionError(failure) : state.storeError,
    lifecycle: deriveLifecycle(state),
    persistence,
    recovery,
    runtime
  };
}
function deriveLifecycle(state) {
  const { persistence } = state;
  if (state.recovery) return "recoverable";
  if (persistence.conflict) return "conflicted";
  if (persistence.status === "saving") return "saving";
  if (persistence.status === "error") return "failed";
  if (state.runtime.status === "dirty") return "dirty";
  if (persistence.status === "saved") return "saved";
  return "idle";
}
function toStoreRevision(token) {
  if (token === null || token === void 0) {
    return null;
  }
  return typeof token === "number" ? token : Number(token);
}
function observeEditorSessionMigration(codec, telemetry, slot) {
  const { migrate } = codec;
  if (!telemetry || !migrate) {
    return codec;
  }
  return {
    ...codec,
    migrate(payload) {
      try {
        const migrated = migrate(payload);
        telemetry.emit("session.migration", { slot, status: "migrated" });
        return migrated;
      } catch (error) {
        telemetry.emit("session.migration", { slot, status: "failed" });
        throw error;
      }
    }
  };
}
export {
  EditorSessionError,
  createEditorSession,
  createIndexedDbEditorSessionStore,
  createLocalStorageEditorSessionStore,
  createMemoryEditorSessionStore,
  toEditorSessionError
};
