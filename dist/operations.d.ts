import { j as EditorOperationRuntimeState, E as EditorOperation, A as ApplyEditorInteractionOperationOptions, a as ApplyEditorOperationOptions, i as EditorOperationRuntimeOptions, k as ReplaceEditorOperationRuntimeCoreStateOptions, h as EditorOperationRuntimeCommandsOptions, g as EditorOperationRuntimeCommandId, b as EditorOperationLogAdapter, R as ReadEditorOperationLogOptions, S as SerializedEditorOperation, l as SerializedEditorOperationLog, d as EditorOperationLogMigrations } from './types-BTCvOO9F.js';
export { c as EditorOperationLogMigration, e as EditorOperationPreflightContext, f as EditorOperationPreflightIssue } from './types-BTCvOO9F.js';
import { EditorChangeOrigin } from './aspects.js';
import { b as EditorRuntimeState } from './types-B6LlmGUo.js';
import { EditorCommandDefinition, EditorHotkeyMap } from './hotkeys.js';
import './history.js';
import './serialization.js';
import './telemetry.js';

declare function createEditorOperationRuntime<TDocument, TSelection = unknown>(options: EditorOperationRuntimeOptions<TDocument, TSelection>): EditorOperationRuntimeState<TDocument, TSelection>;
declare function replaceEditorOperationRuntimeCoreState<TDocument, TSelection = unknown>(state: EditorOperationRuntimeState<TDocument, TSelection>, runtime: EditorRuntimeState<TDocument, TSelection>, options?: ReplaceEditorOperationRuntimeCoreStateOptions): EditorOperationRuntimeState<TDocument, TSelection>;
declare function applyEditorOperation<TDocument, TSelection = unknown>(state: EditorOperationRuntimeState<TDocument, TSelection>, operation: EditorOperation<TDocument, TSelection>, options?: ApplyEditorOperationOptions): EditorOperationRuntimeState<TDocument, TSelection>;
declare function applyEditorInteractionOperation<TDocument, TSelection = unknown>(state: EditorOperationRuntimeState<TDocument, TSelection>, operation: EditorOperation<TDocument, TSelection>, options?: ApplyEditorInteractionOperationOptions): EditorOperationRuntimeState<TDocument, TSelection>;
declare function undoEditorOperationRuntime<TDocument, TSelection = unknown>(state: EditorOperationRuntimeState<TDocument, TSelection>, options?: {
    origin?: EditorChangeOrigin;
}): EditorOperationRuntimeState<TDocument, TSelection>;
declare function redoEditorOperationRuntime<TDocument, TSelection = unknown>(state: EditorOperationRuntimeState<TDocument, TSelection>, options?: {
    origin?: EditorChangeOrigin;
}): EditorOperationRuntimeState<TDocument, TSelection>;

declare const defaultEditorOperationRuntimeCommandHotkeys: EditorHotkeyMap<EditorOperationRuntimeCommandId>;
declare const defaultEditorOperationRuntimeCommandLabels: Record<EditorOperationRuntimeCommandId, string>;
declare function createEditorOperationRuntimeCommands<TDocument, TSelection = unknown>(options: EditorOperationRuntimeCommandsOptions<TDocument, TSelection>): readonly EditorCommandDefinition<EditorOperationRuntimeCommandId>[];

declare function serializeEditorOperationLog<TPayload, TFormat extends string, TVersion extends number | string>(operations: readonly SerializedEditorOperation<TPayload>[], options: {
    format: TFormat;
    schemaVersion: TVersion;
    exportedAt?: string | Date | false;
    metadata?: Record<string, unknown>;
}): SerializedEditorOperationLog<TPayload, TFormat, TVersion>;
declare function readEditorOperationLog<TOperation>(input: unknown, adapter: EditorOperationLogAdapter<TOperation>, options?: ReadEditorOperationLogOptions<TOperation>): readonly TOperation[];

declare function migrateEditorOperationLog<TOperation>(input: unknown, adapter: EditorOperationLogAdapter<TOperation>, migrations?: EditorOperationLogMigrations<TOperation>, seenVersions?: ReadonlySet<string>): unknown;

export { ApplyEditorInteractionOperationOptions, ApplyEditorOperationOptions, EditorOperation, EditorOperationLogAdapter, EditorOperationLogMigrations, EditorOperationRuntimeCommandId, EditorOperationRuntimeCommandsOptions, EditorOperationRuntimeOptions, EditorOperationRuntimeState, ReadEditorOperationLogOptions, ReplaceEditorOperationRuntimeCoreStateOptions, SerializedEditorOperation, SerializedEditorOperationLog, applyEditorInteractionOperation, applyEditorOperation, createEditorOperationRuntime, createEditorOperationRuntimeCommands, defaultEditorOperationRuntimeCommandHotkeys, defaultEditorOperationRuntimeCommandLabels, migrateEditorOperationLog, readEditorOperationLog, redoEditorOperationRuntime, replaceEditorOperationRuntimeCoreState, serializeEditorOperationLog, undoEditorOperationRuntime };
