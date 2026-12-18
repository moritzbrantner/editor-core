type EditorEntityId = string;
type EditorEntityBase = {
    id: EditorEntityId;
    type: string;
    parentId?: EditorEntityId | null;
    order?: string | number;
    metadata?: Record<string, unknown>;
};
type EditorEntityDocument<TEntity extends EditorEntityBase = EditorEntityBase> = {
    entities: Record<EditorEntityId, TEntity>;
    rootIds: readonly EditorEntityId[];
};
type EditorPoint = {
    x: number;
    y: number;
};
type EditorSize = {
    height: number;
    width: number;
};
type EditorBounds = EditorPoint & EditorSize;
type EditorEntityBoundsAdapter<TEntity extends EditorEntityBase = EditorEntityBase> = {
    getBounds: (entity: TEntity) => EditorBounds | null | undefined;
};
type EditorIdFactory = (prefix?: string) => EditorEntityId;
type CreateUniqueEditorIdOptions = {
    fallback?: string;
    separator?: string;
    startIndex?: number;
};
declare function createEditorEntityDocument<TEntity extends EditorEntityBase>(entities: readonly TEntity[], rootIds?: readonly EditorEntityId[]): EditorEntityDocument<TEntity>;
declare function getEditorEntity<TEntity extends EditorEntityBase>(document: EditorEntityDocument<TEntity>, id: EditorEntityId): TEntity | null;
declare function isEditorEntityId(id: unknown): id is EditorEntityId;
declare function createUniqueEditorId(baseId: string, existingIds: ReadonlySet<string> | readonly string[], options?: CreateUniqueEditorIdOptions): EditorEntityId;
declare function createIncrementingEditorIdFactory(options?: {
    prefix?: string;
}): EditorIdFactory;

export { type CreateUniqueEditorIdOptions, type EditorBounds, type EditorEntityBase, type EditorEntityBoundsAdapter, type EditorEntityDocument, type EditorEntityId, type EditorIdFactory, type EditorPoint, type EditorSize, createEditorEntityDocument, createIncrementingEditorIdFactory, createUniqueEditorId, getEditorEntity, isEditorEntityId };
