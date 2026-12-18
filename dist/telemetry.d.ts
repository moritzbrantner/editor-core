/**
 * Provider-neutral, opt-in editor telemetry.
 *
 * Editor Core never sends telemetry on its own. Hosts pass an `EditorTelemetry` created with
 * `createEditorTelemetry` to the runtimes they want to observe; events carry metadata, counts and
 * durations, never user-authored document content. Sink and processor failures are swallowed so
 * telemetry can never break an editor operation.
 */
declare const editorTelemetrySchemaVersion = 1;
type EditorTelemetryIssueCounts = {
    issueCount: number;
    errorCount: number;
    warningCount: number;
};
/** Attributes for every event name Editor Core defines. */
type EditorTelemetryEventMap = {
    /** A semantic operation was applied, rejected by preflight, or left the document unchanged. */
    "operation.apply": EditorTelemetryIssueCounts & {
        operationId: string;
        status: "applied" | "rejected" | "unchanged";
        merged: boolean;
        revision: number;
    };
    "operation.undo": {
        status: "applied" | "empty";
        revision: number;
    };
    "operation.redo": {
        status: "applied" | "empty";
        revision: number;
    };
    /** A command runtime handled a key event. */
    "command.run": {
        status: "ran" | "ignored" | "failed";
        commandId?: string;
        reason?: string;
        errorName?: string;
    };
    /** A Runtime validator produced a summary for one document revision. */
    "validation.summary": EditorTelemetryIssueCounts & {
        revision: number;
    };
    "persistence.load": {
        status: "loaded" | "failed";
        revision: number;
        errorName?: string;
    };
    "persistence.save": {
        status: "saved" | "skipped" | "failed" | "conflict";
        trigger: "manual" | "autosave";
        revision: number;
        reason?: "clean" | "blocked" | "in-flight";
        errorName?: string;
    };
    /** A stored payload was migrated to the current document shape, or could not be. */
    "session.migration": {
        status: "migrated" | "failed";
        slot: string;
    };
    /** A session found, restored or discarded recoverable work. */
    "session.recovery": {
        status: "found" | "restored" | "discarded";
        kind: "unsaved" | "corrupt";
        errorKind?: string;
    };
    /** A plugin validator or operation preflight threw. The error is rethrown unchanged. */
    "plugin.failure": {
        pluginId: string;
        hook: "validator" | "preflight";
        errorName: string;
    };
    /** Host-measured interaction timing, such as a drag or resize gesture. */
    "interaction.performance": {
        interaction: string;
        outcome: "committed" | "cancelled";
        frameCount?: number;
    };
    /** Host-measured document size, as counts rather than content. */
    "document.measurement": {
        metric: string;
        value: number;
        unit?: string;
    };
    /** Host-measured viewport rendering performance. */
    "viewport.measurement": {
        metric: string;
        value: number;
        unit?: string;
    };
};
type EditorTelemetryEventName = keyof EditorTelemetryEventMap;
type EditorTelemetryEvent<TName extends EditorTelemetryEventName = EditorTelemetryEventName> = {
    [Name in TName]: {
        schemaVersion: typeof editorTelemetrySchemaVersion;
        name: Name;
        /** Milliseconds since the Unix epoch. */
        timestamp: number;
        correlationId: string;
        durationMs?: number;
        attributes: EditorTelemetryEventMap[Name];
        /** Host-owned enrichment added by processors. */
        context?: Record<string, unknown>;
    };
}[TName];
type EditorTelemetrySink = (event: EditorTelemetryEvent) => void;
/** Returns the event to deliver, a changed copy (redact/enrich), or `null` to drop it. */
type EditorTelemetryProcessor = (event: EditorTelemetryEvent) => EditorTelemetryEvent | null;
type EditorTelemetryEmitOptions = {
    correlationId?: string;
    durationMs?: number;
};
type EditorTelemetry = {
    emit: <TName extends EditorTelemetryEventName>(name: TName, attributes: EditorTelemetryEventMap[TName], options?: EditorTelemetryEmitOptions) => void;
    /** Creates a correlation ID for a group of related events. */
    correlationId: () => string;
    /** Monotonic milliseconds for measuring durations. */
    now: () => number;
};
type EditorTelemetryOptions = {
    sink: EditorTelemetrySink;
    processors?: readonly EditorTelemetryProcessor[];
    /** Wall-clock milliseconds for event timestamps. Defaults to `Date.now`. */
    clock?: () => number;
    /** Monotonic milliseconds for durations. Defaults to `performance.now` when available. */
    now?: () => number;
    createCorrelationId?: () => string;
    /** Receives sink and processor failures, which are otherwise swallowed. */
    onError?: (error: unknown) => void;
};
declare const noopEditorTelemetrySink: EditorTelemetrySink;
declare function createEditorTelemetry(options: EditorTelemetryOptions): EditorTelemetry;
/** Keeps a random `rate` (0–1) share of events. */
declare function sampleEditorTelemetry(rate: number, random?: () => number): EditorTelemetryProcessor;
/** Drops events whose name is not listed. */
declare function filterEditorTelemetry(names: readonly EditorTelemetryEventName[]): EditorTelemetryProcessor;
/** Merges host context, such as an app version or editor kind, into every event. */
declare function enrichEditorTelemetry(context: Record<string, unknown> | (() => Record<string, unknown>)): EditorTelemetryProcessor;
/** Collects events in memory, for tests and local debugging. */
declare function createEditorTelemetryRecorder(): {
    sink: EditorTelemetrySink;
    events: EditorTelemetryEvent[];
    clear: () => void;
};
/** Emits only when the host opted in. Used by Editor Core integrations. */
declare function emitEditorTelemetry<TName extends EditorTelemetryEventName>(telemetry: EditorTelemetry | undefined, name: TName, attributes: EditorTelemetryEventMap[TName], options?: EditorTelemetryEmitOptions): void;
/** Counts issues by severity; issues without a severity count as errors. */
declare function countEditorTelemetryIssues(issues: readonly object[]): EditorTelemetryIssueCounts;
/** The error's name only; messages may echo document content. */
declare function getEditorTelemetryErrorName(error: unknown): string;

export { type EditorTelemetry, type EditorTelemetryEmitOptions, type EditorTelemetryEvent, type EditorTelemetryEventMap, type EditorTelemetryEventName, type EditorTelemetryIssueCounts, type EditorTelemetryOptions, type EditorTelemetryProcessor, type EditorTelemetrySink, countEditorTelemetryIssues, createEditorTelemetry, createEditorTelemetryRecorder, editorTelemetrySchemaVersion, emitEditorTelemetry, enrichEditorTelemetry, filterEditorTelemetry, getEditorTelemetryErrorName, noopEditorTelemetrySink, sampleEditorTelemetry };
