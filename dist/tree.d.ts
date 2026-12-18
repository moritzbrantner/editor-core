type EditorTreeNodeId = string;
type EditorTreePathSegment = string | number;
type EditorTreePath = readonly EditorTreePathSegment[];
type EditorTreeNode<TMetadata = unknown> = {
    id: EditorTreeNodeId;
    label: string;
    children?: readonly EditorTreeNode<TMetadata>[];
    expandedByDefault?: boolean;
    kind?: string;
    metadata?: TMetadata;
    path?: EditorTreePath;
    selectable?: boolean;
};
/**
 * Projects an editor-owned document model into a stable tree model for navigation UIs.
 *
 * Adapters should return stable node ids so selection and expansion state can survive document
 * edits, reordering, and collaboration sync.
 */
type EditorTreeAdapter<TDocument, TMetadata = unknown> = {
    getRoot: (document: TDocument) => EditorTreeNode<TMetadata>;
};
type EditorTreeState = {
    expandedIds: readonly EditorTreeNodeId[];
    selectedId: EditorTreeNodeId | null;
};
type EditorTreeItem<TMetadata = unknown> = {
    node: EditorTreeNode<TMetadata>;
    depth: number;
    expanded: boolean;
    hasChildren: boolean;
    parentId: EditorTreeNodeId | null;
    selected: boolean;
};
type EditorTreeProjection<TMetadata = unknown> = {
    root: EditorTreeNode<TMetadata>;
    items: readonly EditorTreeItem<TMetadata>[];
    nodesById: ReadonlyMap<EditorTreeNodeId, EditorTreeNode<TMetadata>>;
    parentIdsById: ReadonlyMap<EditorTreeNodeId, EditorTreeNodeId | null>;
    state: EditorTreeState;
};
type EditorTreeItemWindow<TMetadata = unknown> = {
    items: readonly EditorTreeItem<TMetadata>[];
    start: number;
    end: number;
    total: number;
};
type EditorTreeNodePath = readonly EditorTreeNodeId[];
type ProjectEditorTreeOptions = {
    state?: EditorTreeState;
};
declare function createEditorTreeState(options?: Partial<EditorTreeState>): EditorTreeState;
declare function projectEditorTree<TDocument, TMetadata = unknown>(document: TDocument, adapter: EditorTreeAdapter<TDocument, TMetadata>, options?: ProjectEditorTreeOptions): EditorTreeProjection<TMetadata>;
declare function selectEditorTreeNode(state: EditorTreeState, id: EditorTreeNodeId | null): EditorTreeState;
declare function expandEditorTreeNode(state: EditorTreeState, id: EditorTreeNodeId): EditorTreeState;
declare function collapseEditorTreeNode(state: EditorTreeState, id: EditorTreeNodeId): EditorTreeState;
declare function toggleEditorTreeNode(state: EditorTreeState, id: EditorTreeNodeId): EditorTreeState;
declare function getEditorTreeNodePath(projection: Pick<EditorTreeProjection, "parentIdsById">, id: EditorTreeNodeId): EditorTreeNodePath;
declare function expandEditorTreeAncestors(state: EditorTreeState, projection: Pick<EditorTreeProjection, "parentIdsById">, id: EditorTreeNodeId): EditorTreeState;
declare function selectAndRevealEditorTreeNode(state: EditorTreeState, projection: Pick<EditorTreeProjection, "parentIdsById">, id: EditorTreeNodeId): EditorTreeState;
declare function windowEditorTreeItems<TMetadata>(items: readonly EditorTreeItem<TMetadata>[], options: {
    start?: number;
    count: number;
}): EditorTreeItemWindow<TMetadata>;

export { type EditorTreeAdapter, type EditorTreeItem, type EditorTreeItemWindow, type EditorTreeNode, type EditorTreeNodeId, type EditorTreeNodePath, type EditorTreePath, type EditorTreePathSegment, type EditorTreeProjection, type EditorTreeState, type ProjectEditorTreeOptions, collapseEditorTreeNode, createEditorTreeState, expandEditorTreeAncestors, expandEditorTreeNode, getEditorTreeNodePath, projectEditorTree, selectAndRevealEditorTreeNode, selectEditorTreeNode, toggleEditorTreeNode, windowEditorTreeItems };
