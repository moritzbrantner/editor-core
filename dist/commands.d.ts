import { EditorSnapshotHistory, EditorSnapshotHistoryOptions } from './history.js';
import { EditorCommandDefinition, EditorHotkeyMap, EditorHotkeyEvent } from './hotkeys.js';
import { EditorTelemetry } from './telemetry.js';

type EditorCommandDiagnostic<TId extends string = string> = {
    commandId: TId;
    path: string;
    message: string;
    severity: "error" | "warning";
};
declare function getEditorCommandDiagnostics<TId extends string>(commands: readonly EditorCommandDefinition<TId>[]): readonly EditorCommandDiagnostic<TId>[];

type EditorCommandFactoryDefinition<TId extends string, TContext> = {
    id: TId;
    label: string;
    hotkeys?: readonly string[];
    disabled?: (context: TContext) => boolean;
    run?: (context: TContext, event: EditorHotkeyEvent) => void | Promise<void>;
};
type CreateEditorCommandsOptions<TId extends string> = {
    include?: readonly TId[];
    labels?: Partial<Record<TId, string>>;
    hotkeys?: Partial<EditorHotkeyMap<TId>>;
    disabled?: Partial<Record<TId, boolean>>;
};
declare function createEditorCommands<TId extends string, TContext>(definitions: readonly EditorCommandFactoryDefinition<TId, TContext>[], context: TContext, options?: CreateEditorCommandsOptions<TId>): readonly EditorCommandDefinition<TId>[];

type EditorCommandRuntimeEvent = EditorHotkeyEvent & {
    preventDefault?: () => void;
};
type EditorCommandRuntimeOptions<TId extends string> = {
    commands: readonly EditorCommandDefinition<TId>[];
    disabled?: boolean;
    readOnly?: boolean;
    allowEditableTargets?: boolean;
    isInScope?: (event: EditorHotkeyEvent) => boolean;
    /** Opt-in telemetry for command outcomes. */
    telemetry?: EditorTelemetry;
};
type EditorCommandRuntimeMatch<TId extends string> = {
    command: EditorCommandDefinition<TId>;
    commandId: TId;
    hotkey: string;
};
type EditorCommandRuntimeIgnoredReason = "runtime-disabled" | "read-only" | "out-of-scope" | "editable-target" | "no-match" | "missing-run";
type EditorCommandRuntimeRunResult<TId extends string> = {
    status: "ignored";
    reason: EditorCommandRuntimeIgnoredReason;
    commandId?: TId;
} | {
    status: "ran";
    command: EditorCommandDefinition<TId>;
    commandId: TId;
    hotkey: string;
};
type EditorCommandRuntime<TId extends string> = {
    commands: readonly EditorCommandDefinition<TId>[];
    resolve(event: EditorHotkeyEvent): EditorCommandRuntimeMatch<TId> | null;
    run(event: EditorCommandRuntimeEvent): Promise<EditorCommandRuntimeRunResult<TId>>;
    diagnostics(): readonly EditorCommandDiagnostic<TId>[];
};
declare function createEditorCommandRuntime<TId extends string>(options: EditorCommandRuntimeOptions<TId>): EditorCommandRuntime<TId>;

type EditorSnapshotHistoryCommandId = "undo" | "redo" | "reset";
type EditorCommandContext<TDocument, TSelection, TViewport = unknown> = {
    document: TDocument;
    selection: TSelection;
    viewport?: TViewport;
    readOnly?: boolean;
};
type EditorContextualCommandDefinition<TId extends string, TDocument, TSelection, TViewport = unknown> = Omit<EditorCommandDefinition<TId>, "disabled" | "run"> & {
    group?: string;
    menu?: {
        label?: string;
        order?: number;
    };
    canRun?: (context: EditorCommandContext<TDocument, TSelection, TViewport>) => boolean;
    checked?: boolean | ((context: EditorCommandContext<TDocument, TSelection, TViewport>) => boolean);
    run?: (context: EditorCommandContext<TDocument, TSelection, TViewport>) => void | Promise<void>;
};
type EditorResolvedCommandDefinition<TId extends string> = EditorCommandDefinition<TId> & {
    group?: string;
    menu?: {
        label?: string;
        order?: number;
    };
    checked?: boolean;
};
declare const defaultEditorSnapshotHistoryCommandHotkeys: EditorHotkeyMap<EditorSnapshotHistoryCommandId>;
declare const defaultEditorSnapshotHistoryCommandLabels: Record<EditorSnapshotHistoryCommandId, string>;
type EditorSnapshotHistoryCommandRunContext = {
    id: EditorSnapshotHistoryCommandId;
    event: EditorHotkeyEvent;
};
type EditorSnapshotHistoryCommandsOptions<TDocument> = {
    history: EditorSnapshotHistory<TDocument>;
    setHistory: (updater: (history: EditorSnapshotHistory<TDocument>) => EditorSnapshotHistory<TDocument>) => void;
    getResetDocument: () => TDocument;
    historyOptions?: EditorSnapshotHistoryOptions<TDocument>;
    hotkeys?: Partial<EditorHotkeyMap<EditorSnapshotHistoryCommandId>>;
    labels?: Partial<Record<EditorSnapshotHistoryCommandId, string>>;
    disabled?: Partial<Record<EditorSnapshotHistoryCommandId, boolean>>;
    include?: readonly EditorSnapshotHistoryCommandId[];
    onRun?: (context: EditorSnapshotHistoryCommandRunContext) => void | Promise<void>;
};
declare function createEditorSnapshotHistoryCommands<TDocument>(options: EditorSnapshotHistoryCommandsOptions<TDocument>): readonly EditorCommandDefinition<EditorSnapshotHistoryCommandId>[];
declare function resolveEditorCommands<TId extends string, TDocument, TSelection, TViewport = unknown>(commands: readonly EditorContextualCommandDefinition<TId, TDocument, TSelection, TViewport>[], context: EditorCommandContext<TDocument, TSelection, TViewport>): readonly EditorResolvedCommandDefinition<TId>[];
declare function getRunnableEditorCommands<TId extends string>(commands: readonly EditorResolvedCommandDefinition<TId>[]): readonly EditorResolvedCommandDefinition<TId>[];

export { type CreateEditorCommandsOptions, type EditorCommandContext, type EditorCommandDiagnostic, type EditorCommandFactoryDefinition, type EditorCommandRuntime, type EditorCommandRuntimeEvent, type EditorCommandRuntimeIgnoredReason, type EditorCommandRuntimeMatch, type EditorCommandRuntimeOptions, type EditorCommandRuntimeRunResult, type EditorContextualCommandDefinition, type EditorResolvedCommandDefinition, type EditorSnapshotHistoryCommandId, type EditorSnapshotHistoryCommandRunContext, type EditorSnapshotHistoryCommandsOptions, createEditorCommandRuntime, createEditorCommands, createEditorSnapshotHistoryCommands, defaultEditorSnapshotHistoryCommandHotkeys, defaultEditorSnapshotHistoryCommandLabels, getEditorCommandDiagnostics, getRunnableEditorCommands, resolveEditorCommands };
