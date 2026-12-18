import { b as EditorRuntimeState, d as EditorRuntimeUpdate, C as CommitEditorRuntimeOptions, E as EditorRuntimeOptions, R as ResetEditorRuntimeOptions, a as EditorRuntimeSelection } from './types-B6LlmGUo.js';
export { c as EditorRuntimeStatus, e as EditorRuntimeUpdateContext, f as EditorRuntimeValidationIssue, g as EditorRuntimeValidator } from './types-B6LlmGUo.js';
import { EditorChangeOrigin } from './aspects.js';
import { EditorHotkeyMap, EditorCommandDefinition } from './hotkeys.js';
import './history.js';
import './serialization.js';
import './telemetry.js';

declare function createEditorRuntime<TDocument, TSelection = unknown>(options: EditorRuntimeOptions<TDocument, TSelection>): EditorRuntimeState<TDocument, TSelection>;
declare function commitEditorRuntime<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>, update: EditorRuntimeUpdate<TDocument, TSelection>, options?: CommitEditorRuntimeOptions<TSelection>): EditorRuntimeState<TDocument, TSelection>;
declare function undoEditorRuntime<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>, options?: {
    origin?: EditorChangeOrigin;
}): EditorRuntimeState<TDocument, TSelection>;
declare function redoEditorRuntime<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>, options?: {
    origin?: EditorChangeOrigin;
}): EditorRuntimeState<TDocument, TSelection>;
declare function resetEditorRuntime<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>, document: TDocument, options?: ResetEditorRuntimeOptions<TSelection>): EditorRuntimeState<TDocument, TSelection>;
declare function markEditorRuntimeSaved<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>): EditorRuntimeState<TDocument, TSelection>;
declare function setEditorRuntimeSelection<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>, selection: EditorRuntimeSelection<TSelection>): EditorRuntimeState<TDocument, TSelection>;
declare function validateEditorRuntime<TDocument, TSelection = unknown>(state: EditorRuntimeState<TDocument, TSelection>): EditorRuntimeState<TDocument, TSelection>;

type EditorRuntimeCommandId = "undo" | "redo" | "reset" | "save";
type EditorDocumentIoCommandId = "save" | "import" | "export";
declare const defaultEditorRuntimeCommandHotkeys: EditorHotkeyMap<EditorRuntimeCommandId>;
declare const defaultEditorRuntimeCommandLabels: Record<EditorRuntimeCommandId, string>;
declare const defaultEditorDocumentIoCommandHotkeys: EditorHotkeyMap<EditorDocumentIoCommandId>;
declare const defaultEditorDocumentIoCommandLabels: Record<EditorDocumentIoCommandId, string>;
type EditorRuntimeCommandsOptions<TDocument, TSelection = unknown> = {
    runtime: EditorRuntimeState<TDocument, TSelection>;
    setRuntime: (updater: (runtime: EditorRuntimeState<TDocument, TSelection>) => EditorRuntimeState<TDocument, TSelection>) => void;
    getResetDocument: () => TDocument;
    onSave?: (runtime: EditorRuntimeState<TDocument, TSelection>) => void | Promise<void>;
    hotkeys?: Partial<EditorHotkeyMap<EditorRuntimeCommandId>>;
    labels?: Partial<Record<EditorRuntimeCommandId, string>>;
    include?: readonly EditorRuntimeCommandId[];
    disabled?: Partial<Record<EditorRuntimeCommandId, boolean>>;
};
type EditorDocumentIoCommandsOptions<TDocument, TSelection = unknown> = {
    runtime: EditorRuntimeState<TDocument, TSelection>;
    save?: {
        run: (runtime: EditorRuntimeState<TDocument, TSelection>) => void | Promise<void>;
        disabled?: boolean;
    };
    import?: {
        run: () => void | Promise<void>;
        disabled?: boolean;
    };
    export?: {
        run: (runtime: EditorRuntimeState<TDocument, TSelection>) => void | Promise<void>;
        disabled?: boolean;
    };
    hotkeys?: Partial<EditorHotkeyMap<EditorDocumentIoCommandId>>;
    labels?: Partial<Record<EditorDocumentIoCommandId, string>>;
    include?: readonly EditorDocumentIoCommandId[];
};
declare function createEditorRuntimeCommands<TDocument, TSelection = unknown>(options: EditorRuntimeCommandsOptions<TDocument, TSelection>): readonly EditorCommandDefinition<EditorRuntimeCommandId>[];
declare function createEditorDocumentIoCommands<TDocument, TSelection = unknown>(options: EditorDocumentIoCommandsOptions<TDocument, TSelection>): readonly EditorCommandDefinition<EditorDocumentIoCommandId>[];

export { CommitEditorRuntimeOptions, type EditorDocumentIoCommandId, type EditorDocumentIoCommandsOptions, type EditorRuntimeCommandId, type EditorRuntimeCommandsOptions, EditorRuntimeOptions, EditorRuntimeSelection, EditorRuntimeState, EditorRuntimeUpdate, ResetEditorRuntimeOptions, commitEditorRuntime, createEditorDocumentIoCommands, createEditorRuntime, createEditorRuntimeCommands, defaultEditorDocumentIoCommandHotkeys, defaultEditorDocumentIoCommandLabels, defaultEditorRuntimeCommandHotkeys, defaultEditorRuntimeCommandLabels, markEditorRuntimeSaved, redoEditorRuntime, resetEditorRuntime, setEditorRuntimeSelection, undoEditorRuntime, validateEditorRuntime };
