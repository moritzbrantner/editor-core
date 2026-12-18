import { k as EditorPersistenceState, s as EditorRuntimeStateUpdater, E as EditorAutosaveOptions, j as EditorPersistenceScheduler } from './controller-types-lCZA_KuC.js';
import { b as EditorRuntimeState } from './types-B6LlmGUo.js';
import { EditorTelemetry } from './telemetry.js';

type EditorSessionErrorKind = "quota" | "permission" | "migration" | "validation" | "serialization" | "conflict" | "storage";
/** Typed diagnostic for every failure an editor session reports. */
declare class EditorSessionError extends Error {
    readonly kind: EditorSessionErrorKind;
    readonly cause: unknown;
    constructor(kind: EditorSessionErrorKind, message: string, options?: {
        cause?: unknown;
    });
}
/** Classifies any thrown value into an `EditorSessionError`, keeping the original as `cause`. */
declare function toEditorSessionError(error: unknown, fallbackKind?: EditorSessionErrorKind): EditorSessionError;

/**
 * Slots an editor session keeps in its store: the saved `document`, the `snapshot` of the
 * last-known-good save, the `journal` of unsaved work, and the `quarantine` holding a corrupt or
 * unmigratable payload until it is exported or discarded.
 */
type EditorSessionSlot = "document" | "snapshot" | "journal" | "quarantine";
type EditorSessionRecord = {
    value: string;
    /** Store-assigned revision token; it increases on every write to the slot. */
    revision: number;
};
/**
 * Revisioned key-value store behind an editor session.
 *
 * `write` is compare-and-swap: with `expectedRevision` `null` the slot must be empty, with a number
 * the slot's current revision must match, otherwise it throws an `EditorSessionError` of kind
 * `conflict` and leaves the slot unchanged. Omitting `expectedRevision` writes unconditionally.
 */
type EditorSessionStore = {
    read: (slot: EditorSessionSlot) => Promise<EditorSessionRecord | null>;
    write: (slot: EditorSessionSlot, value: string, expectedRevision?: number | null) => Promise<number>;
    remove: (slot: EditorSessionSlot) => Promise<void>;
};
declare function createMemoryEditorSessionStore(): EditorSessionStore;

/** Converts documents to and from the JSON payload an editor session stores. */
type EditorSessionCodec<TDocument> = {
    /** Converts a document to a JSON-compatible payload. Defaults to the document itself. */
    serialize?: (document: TDocument) => unknown;
    /** Upgrades an older stored payload. Throwing marks the payload unmigratable. */
    migrate?: (payload: unknown) => unknown;
    /** Validates a current payload into a document. Throwing marks the payload invalid. */
    parse: (payload: unknown) => TDocument;
};

type EditorSessionLifecycle = "idle" | "dirty" | "saving" | "saved" | "failed" | "conflicted" | "recoverable";
/**
 * Work found on load that the session will not apply or discard on its own: unsaved journal work
 * to restore, or a corrupt/unmigratable payload kept in quarantine for export.
 */
type EditorSessionRecovery<TDocument> = {
    kind: "unsaved";
    document: TDocument;
} | {
    kind: "corrupt";
    payload: string;
    error: EditorSessionError;
};
type EditorSessionState<TDocument, TSelection = unknown> = {
    runtime: EditorRuntimeState<TDocument, TSelection>;
    persistence: EditorPersistenceState;
    lifecycle: EditorSessionLifecycle;
    recovery: EditorSessionRecovery<TDocument> | null;
    /** Typed diagnostic for the latest load, save, journal or recovery failure. */
    error: EditorSessionError | null;
};
type EditorSessionOptions<TDocument, TSelection = unknown> = {
    /** Initial runtime; its document is the fallback when the store is empty or unreadable. */
    runtime: EditorRuntimeState<TDocument, TSelection>;
    store: EditorSessionStore;
    codec: EditorSessionCodec<TDocument>;
    autosave?: boolean | EditorAutosaveOptions;
    /** Journal every unsaved revision so it can be restored after an interruption. */
    journal?: boolean;
    scheduler?: EditorPersistenceScheduler;
    now?: () => string;
    /** Opt-in telemetry for save/autosave, migration and recovery outcomes. */
    telemetry?: EditorTelemetry;
};
type EditorSession<TDocument, TSelection = unknown> = {
    getState: () => EditorSessionState<TDocument, TSelection>;
    subscribe: (listener: () => void) => () => void;
    load: () => Promise<void>;
    /** Applies a runtime transition, schedules autosave and journals unsaved work. */
    update: (updater: EditorRuntimeStateUpdater<TDocument, TSelection>) => void;
    /** Saves now, replacing any scheduled autosave. */
    flush: () => Promise<boolean>;
    cancelAutosave: () => void;
    /** Applies unsaved journal work as a dirty edit. */
    restoreRecovery: () => void;
    /** Drops the journal and quarantine after the caller has exported what it needs. */
    discardRecovery: () => Promise<void>;
    dispose: () => void;
};
declare function createEditorSession<TDocument, TSelection = unknown>(options: EditorSessionOptions<TDocument, TSelection>): EditorSession<TDocument, TSelection>;

export { type EditorSessionStore as E, type EditorSession as a, type EditorSessionCodec as b, EditorSessionError as c, type EditorSessionErrorKind as d, type EditorSessionLifecycle as e, type EditorSessionOptions as f, type EditorSessionRecord as g, type EditorSessionRecovery as h, type EditorSessionSlot as i, type EditorSessionState as j, createEditorSession as k, createMemoryEditorSessionStore as l, toEditorSessionError as t };
