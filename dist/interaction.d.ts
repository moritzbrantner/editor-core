import { j as EditorOperationRuntimeState, E as EditorOperation } from './types-BTCvOO9F.js';
import './aspects.js';
import './hotkeys.js';
import './history.js';
import './types-B6LlmGUo.js';
import './serialization.js';
import './telemetry.js';

type EditorInteractionSession<TDocument, TInteraction = unknown> = {
    committedDocument: TDocument;
    previewDocument: TDocument;
    state: TInteraction | null;
};
declare function createEditorInteractionSession<TDocument>(document: TDocument): EditorInteractionSession<TDocument>;
declare function beginEditorInteraction<TDocument, TInteraction>(session: EditorInteractionSession<TDocument, unknown>, state: TInteraction): EditorInteractionSession<TDocument, TInteraction>;
declare function updateEditorInteractionPreview<TDocument, TInteraction>(session: EditorInteractionSession<TDocument, TInteraction>, previewDocument: TDocument): EditorInteractionSession<TDocument, TInteraction>;
declare function cancelEditorInteraction<TDocument>(session: EditorInteractionSession<TDocument, unknown>): EditorInteractionSession<TDocument>;
declare function commitEditorInteraction<TDocument>(session: EditorInteractionSession<TDocument, unknown>): EditorInteractionSession<TDocument>;
declare function commitEditorInteractionOperation<TDocument, TSelection = unknown>(runtime: EditorOperationRuntimeState<TDocument, TSelection>, operation: EditorOperation<TDocument, TSelection>): EditorOperationRuntimeState<TDocument, TSelection>;
declare function isEditorInteractionActive(state: unknown | null): boolean;

export { type EditorInteractionSession, beginEditorInteraction, cancelEditorInteraction, commitEditorInteraction, commitEditorInteractionOperation, createEditorInteractionSession, isEditorInteractionActive, updateEditorInteractionPreview };
