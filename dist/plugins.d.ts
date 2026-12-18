import { EditorAspectDefinition } from './aspects.js';
import { EditorContextualCommandDefinition, EditorCommandDiagnostic, EditorCommandContext, EditorResolvedCommandDefinition } from './commands.js';
import { e as EditorOperationPreflightContext, f as EditorOperationPreflightIssue } from './types-BTCvOO9F.js';
import { g as EditorRuntimeValidator, E as EditorRuntimeOptions } from './types-B6LlmGUo.js';
import './history.js';
import './hotkeys.js';
import './telemetry.js';
import './serialization.js';

type EditorPlugin<TDocument = unknown, TSelection = unknown> = {
    id: string;
    label?: string;
    commands?: readonly EditorContextualCommandDefinition<string, TDocument, TSelection>[];
    validators?: readonly EditorRuntimeValidator<TDocument>[];
    aspects?: readonly EditorAspectDefinition<TDocument, unknown>[];
    operationPreflight?: readonly ((context: EditorOperationPreflightContext<TDocument, TSelection>) => readonly EditorOperationPreflightIssue[])[];
    metadata?: Record<string, unknown>;
};
type EditorPluginRegistry<TDocument, TSelection> = {
    plugins: readonly EditorPlugin<TDocument, TSelection>[];
    commands: readonly EditorContextualCommandDefinition<string, TDocument, TSelection>[];
    validators: readonly EditorRuntimeValidator<TDocument>[];
    aspects: readonly EditorAspectDefinition<TDocument, unknown>[];
};
type EditorPluginDiagnostic = {
    pluginId: string;
    path: string;
    message: string;
    severity: "error" | "warning";
};
declare function createEditorPluginRegistry<TDocument, TSelection>(plugins: readonly EditorPlugin<TDocument, TSelection>[]): EditorPluginRegistry<TDocument, TSelection>;
declare function getEditorPluginDiagnostics<TDocument, TSelection>(registry: EditorPluginRegistry<TDocument, TSelection>): readonly (EditorPluginDiagnostic | EditorCommandDiagnostic<string>)[];
/**
 * Composes plugin validators, aspects and operation preflight into Runtime options. When
 * `baseOptions.telemetry` is set, a throwing plugin hook is reported as `plugin.failure` and
 * the error is rethrown unchanged.
 */
declare function resolveEditorPluginRuntimeOptions<TDocument, TSelection>(registry: EditorPluginRegistry<TDocument, TSelection>, baseOptions: EditorRuntimeOptions<TDocument, TSelection>): EditorRuntimeOptions<TDocument, TSelection> & {
    preflight: (context: EditorOperationPreflightContext<TDocument, TSelection>) => readonly EditorOperationPreflightIssue[];
};
declare function resolveEditorPluginCommands<TDocument, TSelection>(registry: EditorPluginRegistry<TDocument, TSelection>, context: EditorCommandContext<TDocument, TSelection>): readonly EditorResolvedCommandDefinition<string>[];

export { type EditorPlugin, type EditorPluginDiagnostic, type EditorPluginRegistry, createEditorPluginRegistry, getEditorPluginDiagnostics, resolveEditorPluginCommands, resolveEditorPluginRuntimeOptions };
