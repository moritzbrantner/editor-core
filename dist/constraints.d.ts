import { EditorEntityId } from './entities.js';
import { EditorParseIssue } from './serialization.js';

type EditorConstraintIssueOptions = {
    entityId?: EditorEntityId;
    message: string;
    path?: string;
};
declare function createEditorConstraintIssue(options: EditorConstraintIssueOptions): EditorParseIssue;
declare function validateEditorEntityIssues<TEntity>(entities: readonly TEntity[], validate: (entity: TEntity) => readonly EditorParseIssue[]): readonly EditorParseIssue[];

export { type EditorConstraintIssueOptions, createEditorConstraintIssue, validateEditorEntityIssues };
