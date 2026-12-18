import { k as EditorPersistenceState, b as EditorConflictStorageAdapter, L as LoadEditorRuntimeConflictPersistenceOptions, t as LoadEditorRuntimeConflictPersistenceResult, u as LoadEditorRuntimePersistenceOptions, v as LoadEditorRuntimePersistenceResult, S as SaveEditorRuntimeConflictPersistenceOptions, w as SaveEditorRuntimeConflictPersistenceResult, x as SaveEditorRuntimePersistenceOptions, y as SaveEditorRuntimePersistenceResult, p as EditorRuntimeConflictPersistenceControllerOptions, q as EditorRuntimePersistenceController, r as EditorRuntimePersistenceControllerOptions } from './controller-types-lCZA_KuC.js';
export { E as EditorAutosaveOptions, a as EditorAutosaveRetryOptions, c as EditorPersistedDocument, d as EditorPersistenceClock, e as EditorPersistenceConflictError, f as EditorPersistenceErrorContext, g as EditorPersistenceEvent, h as EditorPersistenceEventHandler, i as EditorPersistenceOperation, j as EditorPersistenceScheduler, l as EditorPersistenceStateUpdater, m as EditorPersistenceStatus, n as EditorPersistenceTimer, o as EditorRevisionToken, s as EditorRuntimeStateUpdater, N as NormalizedEditorAutosaveOptions, z as normalizeEditorAutosaveOptions } from './controller-types-lCZA_KuC.js';
import { EditorStorageAdapter } from './browser.js';
import { b as EditorRuntimeState } from './types-B6LlmGUo.js';
import './telemetry.js';
import './aspects.js';
import './history.js';
import './serialization.js';

declare function createEditorPersistenceState(): EditorPersistenceState;
declare function clearEditorPersistenceConflict(persistence: EditorPersistenceState): EditorPersistenceState;

declare function loadEditorRuntimePersistence<TDocument, TSelection = unknown>(runtime: EditorRuntimeState<TDocument, TSelection>, storage: EditorStorageAdapter<TDocument>, options?: LoadEditorRuntimePersistenceOptions<TDocument, TSelection>): Promise<LoadEditorRuntimePersistenceResult<TDocument, TSelection>>;
declare function loadEditorRuntimeConflictPersistence<TDocument, TSelection = unknown>(runtime: EditorRuntimeState<TDocument, TSelection>, storage: EditorConflictStorageAdapter<TDocument>, options?: LoadEditorRuntimeConflictPersistenceOptions<TDocument, TSelection>): Promise<LoadEditorRuntimeConflictPersistenceResult<TDocument, TSelection>>;

declare function saveEditorRuntimePersistence<TDocument, TSelection = unknown>(runtime: EditorRuntimeState<TDocument, TSelection>, storage: EditorStorageAdapter<TDocument>, options?: SaveEditorRuntimePersistenceOptions): Promise<SaveEditorRuntimePersistenceResult<TDocument, TSelection>>;
declare function saveEditorRuntimeConflictPersistence<TDocument, TSelection = unknown>(runtime: EditorRuntimeState<TDocument, TSelection>, storage: EditorConflictStorageAdapter<TDocument>, options?: SaveEditorRuntimeConflictPersistenceOptions): Promise<SaveEditorRuntimeConflictPersistenceResult<TDocument, TSelection>>;

declare function createEditorRuntimePersistenceController<TDocument, TSelection = unknown>(options: EditorRuntimePersistenceControllerOptions<TDocument, TSelection>): EditorRuntimePersistenceController<TDocument, TSelection>;
declare function createEditorRuntimeConflictPersistenceController<TDocument, TSelection = unknown>(options: EditorRuntimeConflictPersistenceControllerOptions<TDocument, TSelection>): EditorRuntimePersistenceController<TDocument, TSelection>;

export { EditorConflictStorageAdapter, EditorPersistenceState, EditorRuntimeConflictPersistenceControllerOptions, EditorRuntimePersistenceController, EditorRuntimePersistenceControllerOptions, LoadEditorRuntimeConflictPersistenceOptions, LoadEditorRuntimeConflictPersistenceResult, LoadEditorRuntimePersistenceOptions, LoadEditorRuntimePersistenceResult, SaveEditorRuntimeConflictPersistenceOptions, SaveEditorRuntimeConflictPersistenceResult, SaveEditorRuntimePersistenceOptions, SaveEditorRuntimePersistenceResult, clearEditorPersistenceConflict, createEditorPersistenceState, createEditorRuntimeConflictPersistenceController, createEditorRuntimePersistenceController, loadEditorRuntimeConflictPersistence, loadEditorRuntimePersistence, saveEditorRuntimeConflictPersistence, saveEditorRuntimePersistence };
