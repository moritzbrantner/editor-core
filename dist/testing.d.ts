import { d as EditorOperationLogMigrations, b as EditorOperationLogAdapter } from './types-BTCvOO9F.js';
import { EditorDocumentMigrations, EditorParseIssue, EditorDocumentAdapter } from './serialization.js';
import './aspects.js';
import './hotkeys.js';
import './history.js';
import './types-B6LlmGUo.js';
import './telemetry.js';

type EditorAdapterCheckSeverity = "error" | "warning";
type EditorAdapterCheckIssue = {
    caseId: string;
    path: string;
    message: string;
    severity: EditorAdapterCheckSeverity;
};
type EditorAdapterCheckResult<TValue> = {
    ok: boolean;
    value?: TValue;
    issues: readonly EditorAdapterCheckIssue[];
};
type EditorDocumentAdapterCheckCase<TDocument> = {
    id: string;
    input: unknown;
    expected?: TDocument;
    migrations?: EditorDocumentMigrations<TDocument>;
    expectIssues?: readonly EditorParseIssue[];
    roundtrip?: boolean;
};
type EditorOperationLogAdapterCheckCase<TOperation> = {
    id: string;
    input: unknown;
    expected?: readonly TOperation[];
    migrations?: EditorOperationLogMigrations<TOperation>;
    expectIssues?: readonly EditorParseIssue[];
};
declare class EditorAdapterContractError extends Error {
    issues: readonly EditorAdapterCheckIssue[];
    constructor(issues: readonly EditorAdapterCheckIssue[]);
}
declare function checkEditorDocumentAdapter<TDocument>(adapter: EditorDocumentAdapter<TDocument>, testCase: EditorDocumentAdapterCheckCase<TDocument>): EditorAdapterCheckResult<TDocument>;
declare function assertEditorDocumentAdapter<TDocument>(adapter: EditorDocumentAdapter<TDocument>, cases: readonly EditorDocumentAdapterCheckCase<TDocument>[]): void;
declare function checkEditorOperationLogAdapter<TOperation>(adapter: EditorOperationLogAdapter<TOperation>, testCase: EditorOperationLogAdapterCheckCase<TOperation>): EditorAdapterCheckResult<readonly TOperation[]>;
declare function assertEditorOperationLogAdapter<TOperation>(adapter: EditorOperationLogAdapter<TOperation>, cases: readonly EditorOperationLogAdapterCheckCase<TOperation>[]): void;

export { type EditorAdapterCheckIssue, type EditorAdapterCheckResult, type EditorAdapterCheckSeverity, EditorAdapterContractError, type EditorDocumentAdapterCheckCase, type EditorOperationLogAdapterCheckCase, assertEditorDocumentAdapter, assertEditorOperationLogAdapter, checkEditorDocumentAdapter, checkEditorOperationLogAdapter };
