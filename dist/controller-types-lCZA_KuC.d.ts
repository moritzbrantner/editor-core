import { EditorStorageAdapter } from './browser.js';
import { a as EditorRuntimeSelection, b as EditorRuntimeState } from './types-B6LlmGUo.js';
import { EditorTelemetry } from './telemetry.js';

type EditorRevisionToken = string | number;
type EditorPersistenceStatus = "idle" | "loading" | "loaded" | "saving" | "saved" | "error";
type EditorPersistenceOperation = "load" | "save";
type EditorPersistenceState = {
    status: EditorPersistenceStatus;
    operation: EditorPersistenceOperation | null;
    error: unknown | null;
    loadedAt: string | null;
    savedAt: string | null;
    savedRevision: number | null;
    savingRevision: number | null;
    revisionToken?: EditorRevisionToken | null;
    conflict?: EditorPersistenceConflictError | null;
};
type EditorPersistenceErrorContext = {
    operation: EditorPersistenceOperation;
    revision?: number;
};
type EditorPersistenceClock = () => string;
type EditorPersistenceEvent = {
    type: "load-start";
    revision: number;
} | {
    type: "load-success";
    revision: number;
    loadedAt: string;
} | {
    type: "load-error";
    error: unknown;
} | {
    type: "save-start";
    revision: number;
} | {
    type: "save-success";
    revision: number;
    savedAt: string;
} | {
    type: "save-error";
    revision: number;
    error: unknown;
} | {
    type: "save-conflict";
    revision: number;
    error: EditorPersistenceConflictError;
} | {
    type: "revision-token-updated";
    revisionToken: EditorRevisionToken | null;
} | {
    type: "save-skipped";
    revision: number;
    reason: "clean" | "blocked" | "in-flight";
};
type EditorPersistenceEventHandler = (event: EditorPersistenceEvent) => void;
type LoadEditorRuntimePersistenceOptions<TDocument, TSelection = unknown> = {
    fallback?: TDocument;
    selection?: EditorRuntimeSelection<TSelection>;
    now?: EditorPersistenceClock;
    onError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
    onEvent?: EditorPersistenceEventHandler;
};
type LoadEditorRuntimePersistenceResult<TDocument, TSelection = unknown> = {
    runtime: EditorRuntimeState<TDocument, TSelection>;
    persistence: EditorPersistenceState;
};
type SaveEditorRuntimePersistenceOptions = {
    force?: boolean;
    now?: EditorPersistenceClock;
    onError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
    onEvent?: EditorPersistenceEventHandler;
};
type SaveEditorRuntimePersistenceResult<TDocument, TSelection = unknown> = {
    runtime: EditorRuntimeState<TDocument, TSelection>;
    persistence: EditorPersistenceState;
    saved: boolean;
    revision: number;
};
type EditorPersistedDocument<TDocument> = {
    document: TDocument;
    revisionToken?: EditorRevisionToken | null;
    metadata?: Record<string, unknown>;
};
declare class EditorPersistenceConflictError extends Error {
    readonly local: EditorPersistedDocument<unknown>;
    readonly remote?: EditorPersistedDocument<unknown>;
    constructor(message: string, options: {
        local: EditorPersistedDocument<unknown>;
        remote?: EditorPersistedDocument<unknown>;
    });
}

type EditorConflictStorageAdapter<TDocument> = {
    load: () => EditorPersistedDocument<TDocument> | null | Promise<EditorPersistedDocument<TDocument> | null>;
    save: (value: EditorPersistedDocument<TDocument>) => EditorPersistedDocument<TDocument> | Promise<EditorPersistedDocument<TDocument>>;
};
type LoadEditorRuntimeConflictPersistenceOptions<TDocument, TSelection = unknown> = LoadEditorRuntimePersistenceOptions<TDocument, TSelection>;
type LoadEditorRuntimeConflictPersistenceResult<TDocument, TSelection = unknown> = LoadEditorRuntimePersistenceResult<TDocument, TSelection>;
type SaveEditorRuntimeConflictPersistenceOptions = SaveEditorRuntimePersistenceOptions & {
    revisionToken?: EditorRevisionToken | null;
};
type SaveEditorRuntimeConflictPersistenceResult<TDocument, TSelection = unknown> = SaveEditorRuntimePersistenceResult<TDocument, TSelection>;

type EditorAutosaveRetryOptions = {
    attempts?: number;
    delayMs?: number;
};
type EditorAutosaveOptions = {
    delayMs?: number;
    retry?: EditorAutosaveRetryOptions;
    saveLatest?: boolean;
};
type NormalizedEditorAutosaveOptions = {
    delayMs: number;
    enabled: boolean;
    retryAttempts: number;
    retryDelayMs: number;
    saveLatest: boolean;
};
type EditorPersistenceTimer = unknown;
type EditorPersistenceScheduler = {
    setTimeout: (callback: () => void, delayMs: number) => EditorPersistenceTimer;
    clearTimeout: (timer: EditorPersistenceTimer) => void;
};
type EditorRuntimeStateUpdater<TDocument, TSelection = unknown> = EditorRuntimeState<TDocument, TSelection> | ((runtime: EditorRuntimeState<TDocument, TSelection>) => EditorRuntimeState<TDocument, TSelection>);
type EditorPersistenceStateUpdater = EditorPersistenceState | ((persistence: EditorPersistenceState) => EditorPersistenceState);
type EditorRuntimePersistenceControllerOptions<TDocument, TSelection = unknown> = {
    getRuntime: () => EditorRuntimeState<TDocument, TSelection>;
    setRuntime: (updater: EditorRuntimeStateUpdater<TDocument, TSelection>) => void;
    getPersistence: () => EditorPersistenceState;
    setPersistence: (updater: EditorPersistenceStateUpdater) => void;
    storage: EditorStorageAdapter<TDocument>;
    autosave?: boolean | EditorAutosaveOptions;
    canSave?: (runtime: EditorRuntimeState<TDocument, TSelection>) => boolean;
    now?: () => string;
    onError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
    onEvent?: EditorPersistenceEventHandler;
    scheduler?: EditorPersistenceScheduler;
    /** Opt-in telemetry for load, save and autosave outcomes and latency. */
    telemetry?: EditorTelemetry;
};
type EditorRuntimeConflictPersistenceControllerOptions<TDocument, TSelection = unknown> = Omit<EditorRuntimePersistenceControllerOptions<TDocument, TSelection>, "storage"> & {
    storage: EditorConflictStorageAdapter<TDocument>;
};
type EditorRuntimePersistenceController<TDocument, TSelection = unknown> = {
    load: () => Promise<void>;
    save: (options?: {
        force?: boolean;
    }) => Promise<boolean>;
    notifyRuntimeChanged: () => void;
    /** Drops a scheduled autosave without saving; the runtime stays dirty. */
    cancelAutosave: () => void;
    updateOptions: (options: Partial<EditorRuntimePersistenceControllerOptions<TDocument, TSelection> | EditorRuntimeConflictPersistenceControllerOptions<TDocument, TSelection>>) => void;
    dispose: () => void;
};
declare function normalizeEditorAutosaveOptions(autosave: boolean | EditorAutosaveOptions | undefined): NormalizedEditorAutosaveOptions;

export { type EditorAutosaveOptions as E, type LoadEditorRuntimeConflictPersistenceOptions as L, type NormalizedEditorAutosaveOptions as N, type SaveEditorRuntimeConflictPersistenceOptions as S, type EditorAutosaveRetryOptions as a, type EditorConflictStorageAdapter as b, type EditorPersistedDocument as c, type EditorPersistenceClock as d, EditorPersistenceConflictError as e, type EditorPersistenceErrorContext as f, type EditorPersistenceEvent as g, type EditorPersistenceEventHandler as h, type EditorPersistenceOperation as i, type EditorPersistenceScheduler as j, type EditorPersistenceState as k, type EditorPersistenceStateUpdater as l, type EditorPersistenceStatus as m, type EditorPersistenceTimer as n, type EditorRevisionToken as o, type EditorRuntimeConflictPersistenceControllerOptions as p, type EditorRuntimePersistenceController as q, type EditorRuntimePersistenceControllerOptions as r, type EditorRuntimeStateUpdater as s, type LoadEditorRuntimeConflictPersistenceResult as t, type LoadEditorRuntimePersistenceOptions as u, type LoadEditorRuntimePersistenceResult as v, type SaveEditorRuntimeConflictPersistenceResult as w, type SaveEditorRuntimePersistenceOptions as x, type SaveEditorRuntimePersistenceResult as y, normalizeEditorAutosaveOptions as z };
