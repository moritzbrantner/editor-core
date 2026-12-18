import { E as EditorSessionStore } from './session-8PKn9dHz.js';
export { a as EditorSession, b as EditorSessionCodec, c as EditorSessionError, d as EditorSessionErrorKind, e as EditorSessionLifecycle, f as EditorSessionOptions, g as EditorSessionRecord, h as EditorSessionRecovery, i as EditorSessionSlot, j as EditorSessionState, k as createEditorSession, l as createMemoryEditorSessionStore, t as toEditorSessionError } from './session-8PKn9dHz.js';
import './controller-types-lCZA_KuC.js';
import './browser.js';
import './types-B6LlmGUo.js';
import './aspects.js';
import './history.js';
import './serialization.js';
import './telemetry.js';

type LocalStorageEditorSessionStoreOptions = {
    /** Key prefix; each slot is stored under `${key}:${slot}`. */
    key: string;
    storage?: Storage;
};
declare function createLocalStorageEditorSessionStore(options: LocalStorageEditorSessionStoreOptions): EditorSessionStore;
type IndexedDbEditorSessionStoreOptions = {
    databaseName: string;
    /** Object store name, default `editor-session`. */
    storeName?: string;
    indexedDB?: IDBFactory;
};
declare function createIndexedDbEditorSessionStore(options: IndexedDbEditorSessionStoreOptions): EditorSessionStore;

export { EditorSessionStore, type IndexedDbEditorSessionStoreOptions, type LocalStorageEditorSessionStoreOptions, createIndexedDbEditorSessionStore, createLocalStorageEditorSessionStore };
