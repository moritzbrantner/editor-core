import { EditorChangeOrigin } from './aspects.js';
import { EditorHotkeyMap } from './hotkeys.js';
import { EditorTransactionHistory } from './history.js';
import { b as EditorRuntimeState, E as EditorRuntimeOptions } from './types-B6LlmGUo.js';
import { EditorParseIssue } from './serialization.js';

type EditorOperation<TDocument, TSelection = unknown> = {
    id: string;
    label?: string;
    apply: (document: TDocument) => TDocument;
    invert?: (document: TDocument) => TDocument;
    selectionBefore?: TSelection;
    selectionAfter?: TSelection;
    origin?: EditorChangeOrigin;
    mergeKey?: string;
    metadata?: Record<string, unknown>;
};
type EditorOperationPreflightContext<TDocument, TSelection = unknown> = {
    readonly document: TDocument;
    readonly operation: EditorOperation<TDocument, TSelection>;
    readonly runtime: EditorRuntimeState<TDocument, TSelection>;
};
type EditorOperationPreflightIssue = {
    path: string;
    message: string;
    severity?: "error" | "warning";
};
type EditorOperationRuntimeOptions<TDocument, TSelection = unknown> = EditorRuntimeOptions<TDocument, TSelection> & {
    operationHistoryLimit?: number;
    preflight?: (context: EditorOperationPreflightContext<TDocument, TSelection>) => readonly EditorOperationPreflightIssue[];
};
declare class EditorOperationRuntimeStateIdentity {
    private readonly __editorOperationRuntimeStateIdentity;
}
/**
 * Opaque Operation Runtime state created and changed through Operation Runtime transitions.
 *
 * Do not construct, copy with object spread, or deserialize this state. Its identity owns
 * operation preflight, transaction merging, and history-limit policy.
 */
type EditorOperationRuntimeState<TDocument, TSelection = unknown> = EditorOperationRuntimeStateIdentity & {
    readonly runtime: EditorRuntimeState<TDocument, TSelection>;
    readonly operationHistory: EditorTransactionHistory<TDocument, TSelection>;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    readonly lastMergeKey: string | null;
    readonly issues: readonly EditorOperationPreflightIssue[];
};
type ApplyEditorOperationOptions = {
    merge?: boolean;
    recordHistory?: boolean;
};
type ReplaceEditorOperationRuntimeCoreStateOptions = {
    clearIssues?: boolean;
    clearOperationHistory?: boolean;
};
type ApplyEditorInteractionOperationOptions = {
    origin?: EditorChangeOrigin;
};
type SerializedEditorOperation<TPayload = unknown, TType extends string = string, TVersion extends number | string = number> = {
    id: string;
    type: TType;
    schemaVersion: TVersion;
    payload: TPayload;
    label?: string;
    origin?: EditorChangeOrigin;
    mergeKey?: string;
    createdAt?: string;
    metadata?: Record<string, unknown>;
};
type SerializedEditorOperationLog<TPayload = unknown, TFormat extends string = string, TVersion extends number | string = number> = {
    format: TFormat;
    schemaVersion: TVersion;
    operations: readonly SerializedEditorOperation<TPayload>[];
    exportedAt?: string;
    metadata?: Record<string, unknown>;
};
type EditorOperationLogAdapter<TOperation> = {
    format: string;
    schemaVersion: number | string;
    read: (input: unknown, path?: string) => TOperation;
    normalize?: (operation: TOperation) => TOperation;
    validate?: (operation: TOperation) => readonly EditorParseIssue[];
};
type EditorOperationLogMigration<TOperation> = (input: SerializedEditorOperationLog<unknown>, adapter: EditorOperationLogAdapter<TOperation>) => SerializedEditorOperationLog<unknown> | unknown;
type EditorOperationLogMigrations<TOperation> = Record<string | number, EditorOperationLogMigration<TOperation>>;
type ReadEditorOperationLogOptions<TOperation> = {
    migrations?: EditorOperationLogMigrations<TOperation>;
    path?: string;
};
type EditorOperationRuntimeCommandId = "undo" | "redo";
type EditorOperationRuntimeCommandsOptions<TDocument, TSelection = unknown> = {
    editor: EditorOperationRuntimeState<TDocument, TSelection>;
    setEditor: (updater: (editor: EditorOperationRuntimeState<TDocument, TSelection>) => EditorOperationRuntimeState<TDocument, TSelection>) => void;
    hotkeys?: Partial<EditorHotkeyMap<EditorOperationRuntimeCommandId>>;
    labels?: Partial<Record<EditorOperationRuntimeCommandId, string>>;
    disabled?: Partial<Record<EditorOperationRuntimeCommandId, boolean>>;
};

export type { ApplyEditorInteractionOperationOptions as A, EditorOperation as E, ReadEditorOperationLogOptions as R, SerializedEditorOperation as S, ApplyEditorOperationOptions as a, EditorOperationLogAdapter as b, EditorOperationLogMigration as c, EditorOperationLogMigrations as d, EditorOperationPreflightContext as e, EditorOperationPreflightIssue as f, EditorOperationRuntimeCommandId as g, EditorOperationRuntimeCommandsOptions as h, EditorOperationRuntimeOptions as i, EditorOperationRuntimeState as j, ReplaceEditorOperationRuntimeCoreStateOptions as k, SerializedEditorOperationLog as l };
