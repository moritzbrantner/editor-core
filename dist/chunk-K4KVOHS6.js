import {
  applyEditorInteractionOperation
} from "./chunk-XLUZVQ7O.js";

// src/interaction.ts
function createEditorInteractionSession(document) {
  return {
    committedDocument: document,
    previewDocument: document,
    state: null
  };
}
function beginEditorInteraction(session, state) {
  return {
    committedDocument: session.committedDocument,
    previewDocument: session.committedDocument,
    state
  };
}
function updateEditorInteractionPreview(session, previewDocument) {
  return {
    ...session,
    previewDocument
  };
}
function cancelEditorInteraction(session) {
  return createEditorInteractionSession(session.committedDocument);
}
function commitEditorInteraction(session) {
  return createEditorInteractionSession(session.previewDocument);
}
function commitEditorInteractionOperation(runtime, operation) {
  return applyEditorInteractionOperation(runtime, operation);
}
function isEditorInteractionActive(state) {
  return state !== null;
}

export {
  createEditorInteractionSession,
  beginEditorInteraction,
  updateEditorInteractionPreview,
  cancelEditorInteraction,
  commitEditorInteraction,
  commitEditorInteractionOperation,
  isEditorInteractionActive
};
