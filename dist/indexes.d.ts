import { EditorEntityBase, EditorEntityId, EditorEntityDocument } from './entities.js';
import { EditorParseIssue } from './serialization.js';

type EditorEntityIndexes<TEntity extends EditorEntityBase = EditorEntityBase> = {
    entitiesById: ReadonlyMap<EditorEntityId, TEntity>;
    childrenByParentId: ReadonlyMap<EditorEntityId | null, readonly TEntity[]>;
    parentByChildId: ReadonlyMap<EditorEntityId, EditorEntityId | null>;
    orderedRootIds: readonly EditorEntityId[];
};
declare function createEditorEntityIndexes<TEntity extends EditorEntityBase>(document: EditorEntityDocument<TEntity>): EditorEntityIndexes<TEntity>;
declare function groupEditorValidationIssuesByEntityId(issues: readonly EditorParseIssue[]): ReadonlyMap<EditorEntityId, readonly EditorParseIssue[]>;

export { type EditorEntityIndexes, createEditorEntityIndexes, groupEditorValidationIssuesByEntityId };
