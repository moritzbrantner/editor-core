import { EditorChangeOrigin, EditorAspectSnapshot, EditorAspectDefinition } from './aspects.js';
import { EditorSnapshotHistory, EditorSnapshotHistoryOptions } from './history.js';
import { EditorParseIssue } from './serialization.js';
import { EditorTelemetry } from './telemetry.js';

type EditorRuntimeStatus = "clean" | "dirty";
type EditorRuntimeSelection<TSelection = unknown> = TSelection | null;
type EditorRuntimeUpdateContext<TDocument, TSelection = unknown> = {
    readonly document: TDocument;
    readonly selection: EditorRuntimeSelection<TSelection>;
    readonly revision: number;
};
type EditorRuntimeUpdate<TDocument, TSelection = unknown> = TDocument | ((context: EditorRuntimeUpdateContext<TDocument, TSelection>) => TDocument);
type EditorRuntimeValidationIssue = EditorParseIssue;
type EditorRuntimeValidator<TDocument> = (document: TDocument) => readonly EditorRuntimeValidationIssue[];
type EditorRuntimeOptions<TDocument, TSelection = unknown> = {
    initialDocument: TDocument;
    initialSelection?: EditorRuntimeSelection<TSelection>;
    history?: EditorSnapshotHistoryOptions<TDocument>;
    validate?: EditorRuntimeValidator<TDocument>;
    aspects?: readonly EditorAspectDefinition<TDocument, unknown>[];
    origin?: EditorChangeOrigin;
    /** Opt-in telemetry for validation summaries and the operations built on this Runtime. */
    telemetry?: EditorTelemetry;
};
declare class EditorRuntimeStateIdentity {
    private readonly __editorRuntimeStateIdentity;
}
/**
 * Opaque Runtime state created and changed through the Runtime factory and transitions.
 *
 * Do not construct, copy with object spread, or deserialize Runtime state. Persistence restores
 * documents through Runtime transitions instead of restoring this state value.
 */
type EditorRuntimeState<TDocument, TSelection = unknown> = EditorRuntimeStateIdentity & {
    readonly document: TDocument;
    readonly selection: EditorRuntimeSelection<TSelection>;
    readonly history: EditorSnapshotHistory<TDocument>;
    readonly revision: number;
    readonly savedRevision: number;
    readonly status: EditorRuntimeStatus;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    readonly issues: readonly EditorRuntimeValidationIssue[];
    readonly aspectSnapshot: EditorAspectSnapshot<TDocument>;
    readonly origin?: EditorChangeOrigin;
};
type CommitEditorRuntimeOptions<TSelection = unknown> = {
    selection?: EditorRuntimeSelection<TSelection>;
    origin?: EditorChangeOrigin;
    markSaved?: boolean;
};
type ResetEditorRuntimeOptions<TSelection = unknown> = {
    selection?: EditorRuntimeSelection<TSelection>;
    origin?: EditorChangeOrigin;
    markSaved?: boolean;
};

export type { CommitEditorRuntimeOptions as C, EditorRuntimeOptions as E, ResetEditorRuntimeOptions as R, EditorRuntimeSelection as a, EditorRuntimeState as b, EditorRuntimeStatus as c, EditorRuntimeUpdate as d, EditorRuntimeUpdateContext as e, EditorRuntimeValidationIssue as f, EditorRuntimeValidator as g };
