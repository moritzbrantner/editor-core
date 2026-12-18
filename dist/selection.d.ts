import { EditorEntityId } from './entities.js';
import { EditorTreeNode, EditorTreeNodeId } from './tree.js';

type EditorSelection = {
    kind: "empty";
} | {
    kind: "entity";
    ids: readonly EditorEntityId[];
    anchorId?: EditorEntityId;
} | {
    kind: "range";
    anchorId: EditorEntityId;
    focusId: EditorEntityId;
};
declare const emptyEditorSelection: EditorSelection;
declare function createEditorEntitySelection(ids: readonly EditorEntityId[], anchorId?: EditorEntityId | undefined): EditorSelection;
declare function getEditorSelectedEntityIds(selection: EditorSelection | null): EditorEntityId[];
declare function isEditorEntitySelected(selection: EditorSelection | null, id: EditorEntityId): boolean;
declare function addEditorEntityToSelection(selection: EditorSelection | null, id: EditorEntityId): EditorSelection;
declare function removeEditorEntityFromSelection(selection: EditorSelection | null, id: EditorEntityId): EditorSelection;
declare function toggleEditorEntitySelection(selection: EditorSelection | null, id: EditorEntityId): EditorSelection;
declare function normalizeEditorSelection(selection: EditorSelection | null, exists: (id: EditorEntityId) => boolean): EditorSelection;
declare function editorSelectionFromTreeNode(node: EditorTreeNode<{
    entityId?: EditorEntityId;
}> | EditorTreeNode): EditorSelection;
declare function getEditorSelectionPrimaryEntityId(selection: EditorSelection | null): EditorEntityId | null;
declare function getEditorSelectionTreeNodeId(selection: EditorSelection | null, mapEntityIdToTreeNodeId?: (id: EditorEntityId) => EditorTreeNodeId | null | undefined): EditorTreeNodeId | null;

export { type EditorSelection, addEditorEntityToSelection, createEditorEntitySelection, editorSelectionFromTreeNode, emptyEditorSelection, getEditorSelectedEntityIds, getEditorSelectionPrimaryEntityId, getEditorSelectionTreeNodeId, isEditorEntitySelected, normalizeEditorSelection, removeEditorEntityFromSelection, toggleEditorEntitySelection };
