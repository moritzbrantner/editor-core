# API Report

Generated from the public declaration files in `dist`. Run `bun run api:update` after intentional API changes.

Review API-report diffs as release inputs: changed exported names, changed option shapes, changed defaults, and removed types should be reflected in `CHANGELOG.md`. While the package is in `0.x`, classify public API changes as patch or minor changes according to the semver policy in the changelog.

## aspects.d.ts

```ts
type EditorChangeOrigin = {
  actorId?: string;
  clientId?: string;
  source?: string;
  timestamp?: string;
  transactionId?: string;
  metadata?: Record<string, unknown>;
};
type EditorAspectContext<TDocument> = {
  readonly document: TDocument;
  readonly origin?: EditorChangeOrigin;
  readonly revision: number;
};
/**
 * A derived value that can be recomputed from a document revision.
 *
 * Aspects are useful for cached editor metadata such as validation summaries, word counts, or
 * indexing state that should report whether it changed since the previous snapshot.
 */
type EditorAspectDefinition<TDocument, TValue> = {
  id: string;
  label?: string;
  derive: (context: EditorAspectContext<TDocument>) => TValue;
  equals?(left: TValue, right: TValue): boolean;
};
type EditorResolvedAspect<TValue> = {
  readonly id: string;
  readonly label?: string;
  readonly value: TValue;
  readonly changed: boolean;
};
type ResolveEditorAspectsOptions<TDocument> = {
  origin?: EditorChangeOrigin;
  previous?: EditorAspectSnapshot<TDocument>;
  revision?: number;
};
type EditorAspectSnapshot<TDocument> = {
  readonly document: TDocument;
  readonly origin?: EditorChangeOrigin;
  readonly revision: number;
  readonly aspects: Readonly<Record<string, EditorResolvedAspect<unknown>>>;
};
declare function createEditorAspect<TDocument, TValue>(
  definition: EditorAspectDefinition<TDocument, TValue>,
): EditorAspectDefinition<TDocument, TValue>;
declare function resolveEditorAspects<TDocument>(
  document: TDocument,
  definitions: readonly EditorAspectDefinition<TDocument, unknown>[],
  options?: ResolveEditorAspectsOptions<TDocument>,
): EditorAspectSnapshot<TDocument>;
declare function getEditorResolvedAspect<TValue>(
  snapshot: EditorAspectSnapshot<unknown>,
  id: string,
): EditorResolvedAspect<TValue> | null;

export {
  type EditorAspectContext,
  type EditorAspectDefinition,
  type EditorAspectSnapshot,
  type EditorChangeOrigin,
  type EditorResolvedAspect,
  type ResolveEditorAspectsOptions,
  createEditorAspect,
  getEditorResolvedAspect,
  resolveEditorAspects,
};
```

## browser.d.ts

```ts
type DownloadEditorJsonOptions = {
  adapter?: EditorDownloadAdapter;
  filename?: string;
  pretty?: boolean | number;
};
type ReadEditorJsonFileOptions<TValue> = {
  parse?: (input: unknown) => TValue;
};
type EditorBrowserErrorContext =
  | {
      operation: "clipboard-read";
    }
  | {
      key?: string;
      operation: "storage-load";
    }
  | {
      key?: string;
      operation: "storage-save";
    };
type EditorBrowserErrorHandler = (error: unknown, context: EditorBrowserErrorContext) => void;
type EditorStorageAdapter<TValue> = {
  load: () => TValue | null | Promise<TValue | null>;
  save: (value: TValue) => void | Promise<void>;
};
type EditorDownloadAdapter = {
  downloadJson(value: unknown, options?: DownloadEditorJsonOptions): void;
};
type EditorClipboardAdapter = {
  readText(): Promise<string | null>;
  writeText(text: string): Promise<boolean>;
};
type LocalStorageEditorStorageOptions<TValue> = {
  key: string;
  storage?: Storage;
  parse?: (input: unknown) => TValue;
  serialize?: (value: TValue) => unknown;
  onError?: EditorBrowserErrorHandler;
};
type EditorClipboardFallback = {
  text?: string | null;
};
type EditorClipboardJsonOptions = {
  adapter?: EditorClipboardAdapter;
  fallback?: EditorClipboardFallback;
  onError?: EditorBrowserErrorHandler;
};
type LoadEditorStorageOptions<TValue> = {
  normalize?: (value: TValue) => TValue;
  onError?: EditorBrowserErrorHandler;
};
type SaveEditorStorageOptions<TValue> = {
  normalize?: (value: TValue) => TValue;
  onError?: EditorBrowserErrorHandler;
};
declare function ensureEditorJsonFilename(filename: string): string;
declare function downloadEditorJson(value: unknown, options?: DownloadEditorJsonOptions): void;
declare function createBrowserDownloadAdapter(): EditorDownloadAdapter;
declare function readEditorJsonFile<TValue = unknown>(
  file: Blob,
  options?: ReadEditorJsonFileOptions<TValue>,
): Promise<TValue>;
declare function createLocalStorageEditorStorage<TValue>(
  options: LocalStorageEditorStorageOptions<TValue>,
): EditorStorageAdapter<TValue>;
declare function loadEditorStorage<TValue>(
  storage: EditorStorageAdapter<TValue>,
  fallback: TValue,
  options?: LoadEditorStorageOptions<TValue>,
): Promise<TValue>;
declare function saveEditorStorage<TValue>(
  storage: EditorStorageAdapter<TValue>,
  value: TValue,
  options?: SaveEditorStorageOptions<TValue>,
): Promise<void>;
declare function writeEditorClipboardJson(
  payload: unknown,
  options?: EditorClipboardJsonOptions,
): Promise<boolean>;
declare function readEditorClipboardJson<TValue = unknown>(
  options?: EditorClipboardJsonOptions,
): Promise<TValue | null>;
declare function createBrowserClipboardAdapter(
  fallback?: EditorClipboardFallback,
): EditorClipboardAdapter;

export {
  type DownloadEditorJsonOptions,
  type EditorBrowserErrorContext,
  type EditorBrowserErrorHandler,
  type EditorClipboardAdapter,
  type EditorClipboardFallback,
  type EditorClipboardJsonOptions,
  type EditorDownloadAdapter,
  type EditorStorageAdapter,
  type LoadEditorStorageOptions,
  type LocalStorageEditorStorageOptions,
  type ReadEditorJsonFileOptions,
  type SaveEditorStorageOptions,
  createBrowserClipboardAdapter,
  createBrowserDownloadAdapter,
  createLocalStorageEditorStorage,
  downloadEditorJson,
  ensureEditorJsonFilename,
  loadEditorStorage,
  readEditorClipboardJson,
  readEditorJsonFile,
  saveEditorStorage,
  writeEditorClipboardJson,
};
```

## commands.d.ts

```ts
import { EditorSnapshotHistory, EditorSnapshotHistoryOptions } from "./history.js";
import { EditorCommandDefinition, EditorHotkeyMap, EditorHotkeyEvent } from "./hotkeys.js";
import { EditorTelemetry } from "./telemetry.js";

type EditorCommandDiagnostic<TId extends string = string> = {
  commandId: TId;
  path: string;
  message: string;
  severity: "error" | "warning";
};
declare function getEditorCommandDiagnostics<TId extends string>(
  commands: readonly EditorCommandDefinition<TId>[],
): readonly EditorCommandDiagnostic<TId>[];

type EditorCommandFactoryDefinition<TId extends string, TContext> = {
  id: TId;
  label: string;
  hotkeys?: readonly string[];
  disabled?: (context: TContext) => boolean;
  run?: (context: TContext, event: EditorHotkeyEvent) => void | Promise<void>;
};
type CreateEditorCommandsOptions<TId extends string> = {
  include?: readonly TId[];
  labels?: Partial<Record<TId, string>>;
  hotkeys?: Partial<EditorHotkeyMap<TId>>;
  disabled?: Partial<Record<TId, boolean>>;
};
declare function createEditorCommands<TId extends string, TContext>(
  definitions: readonly EditorCommandFactoryDefinition<TId, TContext>[],
  context: TContext,
  options?: CreateEditorCommandsOptions<TId>,
): readonly EditorCommandDefinition<TId>[];

type EditorCommandRuntimeEvent = EditorHotkeyEvent & {
  preventDefault?: () => void;
};
type EditorCommandRuntimeOptions<TId extends string> = {
  commands: readonly EditorCommandDefinition<TId>[];
  disabled?: boolean;
  readOnly?: boolean;
  allowEditableTargets?: boolean;
  isInScope?: (event: EditorHotkeyEvent) => boolean;
  /** Opt-in telemetry for command outcomes. */
  telemetry?: EditorTelemetry;
};
type EditorCommandRuntimeMatch<TId extends string> = {
  command: EditorCommandDefinition<TId>;
  commandId: TId;
  hotkey: string;
};
type EditorCommandRuntimeIgnoredReason =
  | "runtime-disabled"
  | "read-only"
  | "out-of-scope"
  | "editable-target"
  | "no-match"
  | "missing-run";
type EditorCommandRuntimeRunResult<TId extends string> =
  | {
      status: "ignored";
      reason: EditorCommandRuntimeIgnoredReason;
      commandId?: TId;
    }
  | {
      status: "ran";
      command: EditorCommandDefinition<TId>;
      commandId: TId;
      hotkey: string;
    };
type EditorCommandRuntime<TId extends string> = {
  commands: readonly EditorCommandDefinition<TId>[];
  resolve(event: EditorHotkeyEvent): EditorCommandRuntimeMatch<TId> | null;
  run(event: EditorCommandRuntimeEvent): Promise<EditorCommandRuntimeRunResult<TId>>;
  diagnostics(): readonly EditorCommandDiagnostic<TId>[];
};
declare function createEditorCommandRuntime<TId extends string>(
  options: EditorCommandRuntimeOptions<TId>,
): EditorCommandRuntime<TId>;

type EditorSnapshotHistoryCommandId = "undo" | "redo" | "reset";
type EditorCommandContext<TDocument, TSelection, TViewport = unknown> = {
  document: TDocument;
  selection: TSelection;
  viewport?: TViewport;
  readOnly?: boolean;
};
type EditorContextualCommandDefinition<
  TId extends string,
  TDocument,
  TSelection,
  TViewport = unknown,
> = Omit<EditorCommandDefinition<TId>, "disabled" | "run"> & {
  group?: string;
  menu?: {
    label?: string;
    order?: number;
  };
  canRun?: (context: EditorCommandContext<TDocument, TSelection, TViewport>) => boolean;
  checked?:
    | boolean
    | ((context: EditorCommandContext<TDocument, TSelection, TViewport>) => boolean);
  run?: (context: EditorCommandContext<TDocument, TSelection, TViewport>) => void | Promise<void>;
};
type EditorResolvedCommandDefinition<TId extends string> = EditorCommandDefinition<TId> & {
  group?: string;
  menu?: {
    label?: string;
    order?: number;
  };
  checked?: boolean;
};
declare const defaultEditorSnapshotHistoryCommandHotkeys: EditorHotkeyMap<EditorSnapshotHistoryCommandId>;
declare const defaultEditorSnapshotHistoryCommandLabels: Record<
  EditorSnapshotHistoryCommandId,
  string
>;
type EditorSnapshotHistoryCommandRunContext = {
  id: EditorSnapshotHistoryCommandId;
  event: EditorHotkeyEvent;
};
type EditorSnapshotHistoryCommandsOptions<TDocument> = {
  history: EditorSnapshotHistory<TDocument>;
  setHistory: (
    updater: (history: EditorSnapshotHistory<TDocument>) => EditorSnapshotHistory<TDocument>,
  ) => void;
  getResetDocument: () => TDocument;
  historyOptions?: EditorSnapshotHistoryOptions<TDocument>;
  hotkeys?: Partial<EditorHotkeyMap<EditorSnapshotHistoryCommandId>>;
  labels?: Partial<Record<EditorSnapshotHistoryCommandId, string>>;
  disabled?: Partial<Record<EditorSnapshotHistoryCommandId, boolean>>;
  include?: readonly EditorSnapshotHistoryCommandId[];
  onRun?: (context: EditorSnapshotHistoryCommandRunContext) => void | Promise<void>;
};
declare function createEditorSnapshotHistoryCommands<TDocument>(
  options: EditorSnapshotHistoryCommandsOptions<TDocument>,
): readonly EditorCommandDefinition<EditorSnapshotHistoryCommandId>[];
declare function resolveEditorCommands<
  TId extends string,
  TDocument,
  TSelection,
  TViewport = unknown,
>(
  commands: readonly EditorContextualCommandDefinition<TId, TDocument, TSelection, TViewport>[],
  context: EditorCommandContext<TDocument, TSelection, TViewport>,
): readonly EditorResolvedCommandDefinition<TId>[];
declare function getRunnableEditorCommands<TId extends string>(
  commands: readonly EditorResolvedCommandDefinition<TId>[],
): readonly EditorResolvedCommandDefinition<TId>[];

export {
  type CreateEditorCommandsOptions,
  type EditorCommandContext,
  type EditorCommandDiagnostic,
  type EditorCommandFactoryDefinition,
  type EditorCommandRuntime,
  type EditorCommandRuntimeEvent,
  type EditorCommandRuntimeIgnoredReason,
  type EditorCommandRuntimeMatch,
  type EditorCommandRuntimeOptions,
  type EditorCommandRuntimeRunResult,
  type EditorContextualCommandDefinition,
  type EditorResolvedCommandDefinition,
  type EditorSnapshotHistoryCommandId,
  type EditorSnapshotHistoryCommandRunContext,
  type EditorSnapshotHistoryCommandsOptions,
  createEditorCommandRuntime,
  createEditorCommands,
  createEditorSnapshotHistoryCommands,
  defaultEditorSnapshotHistoryCommandHotkeys,
  defaultEditorSnapshotHistoryCommandLabels,
  getEditorCommandDiagnostics,
  getRunnableEditorCommands,
  resolveEditorCommands,
};
```

## conformance.d.ts

```ts
type EditorConformanceCapability =
  | "transition"
  | "normalization"
  | "history"
  | "serialization"
  | "migration"
  | "persistence"
  | "import"
  | "readOnly"
  | "dirtyState"
  | "interaction";
type EditorConformanceIssue = {
  capability: EditorConformanceCapability;
  message: string;
  path?: string;
};
type EditorConformanceResult = {
  ok: boolean;
  issues: readonly EditorConformanceIssue[];
};
type EditorConformanceHistoryAdapter<TDocument, TAction, THistory, TSelection = never> = {
  create: (document: TDocument) => THistory;
  apply: (history: THistory, action: TAction) => THistory;
  undo: (history: THistory) => THistory;
  redo: (history: THistory) => THistory;
  getDocument: (history: THistory) => TDocument;
  getSelection?: (history: THistory) => TSelection;
  selectionFingerprint?: (selection: TSelection) => string;
};

/**
 * Executes the consumer's registered commands while the editor is read-only. Every suite action
 * must leave the document semantically and physically unchanged.
 */
type EditorConformanceReadOnlyAdapter<TDocument, TAction> = {
  execute: (document: TDocument, action: TAction) => TDocument;
};
/**
 * The consumer's dirty/saved state. Dirty may change only through a semantic document edit:
 * a suite action that leaves the document semantically unchanged must keep the flag, an edit
 * must set it, and `markSaved` must clear it.
 */
type EditorConformanceDirtyStateAdapter<TDocument, TAction, TState> = {
  create: (document: TDocument) => TState;
  apply: (state: TState, action: TAction) => TState;
  markSaved: (state: TState) => TState;
  isDirty: (state: TState) => boolean;
  getDocument: (state: TState) => TDocument;
};
/** A drag, resize or other interaction that starts and is cancelled on top of a history. */
type EditorConformanceCancelledInteractionCase<THistory> = {
  cancel: (history: THistory) => THistory;
  name?: string;
};
type EditorConformanceInteractionAdapter<THistory> = {
  cancelled: readonly EditorConformanceCancelledInteractionCase<THistory>[];
};

type EditorConformanceRoundtripCase<TDocument> = {
  document: TDocument;
  name?: string;
};
type EditorConformanceRoundtripAdapter<TDocument, TSerialized> = {
  serialize: (document: TDocument) => TSerialized;
  parse: (serialized: TSerialized) => TDocument;
  cases?: readonly EditorConformanceRoundtripCase<TDocument>[];
};
type EditorConformanceNormalizationAdapter<TDocument> = {
  normalize: (document: TDocument) => TDocument;
};
type EditorConformanceMigrationCase<TDocument, TSerialized> = {
  input: TSerialized;
  expectedDocument: TDocument;
  name?: string;
};
type EditorConformanceMigrationAdapter<TDocument, TSerialized> = {
  cases: readonly EditorConformanceMigrationCase<TDocument, TSerialized>[];
  migrate: (input: TSerialized) => TSerialized;
  parse: (serialized: TSerialized) => TDocument;
};
type EditorConformanceImportDiagnostic = {
  message: string;
  path?: string;
};
type EditorConformanceInvalidImportCase<TInput> = {
  input: TInput;
  name?: string;
};
type EditorConformanceInvalidImportResult<TDocument> = {
  document: TDocument;
  diagnostics: readonly EditorConformanceImportDiagnostic[];
};
type EditorConformanceInvalidImportAdapter<TDocument, TInput> = {
  cases: readonly EditorConformanceInvalidImportCase<TInput>[];
  attempt: (document: TDocument, input: TInput) => EditorConformanceInvalidImportResult<TDocument>;
};
type EditorConformanceSuite<
  TDocument,
  TAction,
  THistory = never,
  TSerialized = never,
  TPersisted = never,
  TSelection = never,
  TImportInput = never,
  TDirtyState = never,
> = {
  createDocument: () => TDocument;
  actions: readonly TAction[];
  apply: (document: TDocument, action: TAction) => TDocument;
  normalization?: EditorConformanceNormalizationAdapter<TDocument>;
  history?: EditorConformanceHistoryAdapter<TDocument, TAction, THistory, TSelection>;
  serialization?: EditorConformanceRoundtripAdapter<TDocument, TSerialized>;
  migration?: EditorConformanceMigrationAdapter<TDocument, TSerialized>;
  persistence?: EditorConformanceRoundtripAdapter<TDocument, TPersisted>;
  invalidImports?: EditorConformanceInvalidImportAdapter<TDocument, TImportInput>;
  readOnly?: EditorConformanceReadOnlyAdapter<TDocument, TAction>;
  dirtyState?: EditorConformanceDirtyStateAdapter<TDocument, TAction, TDirtyState>;
  /** Requires `history`: cancelled interactions must not enter it. */
  interactions?: EditorConformanceInteractionAdapter<THistory>;
  equals?: (left: TDocument, right: TDocument) => boolean;
};
declare class EditorConformanceError extends Error {
  readonly issues: readonly EditorConformanceIssue[];
  constructor(issues: readonly EditorConformanceIssue[]);
}
declare function checkEditorConformanceSuite<
  TDocument,
  TAction,
  THistory = never,
  TSerialized = never,
  TPersisted = never,
  TSelection = never,
  TImportInput = never,
  TDirtyState = never,
>(
  suite: EditorConformanceSuite<
    TDocument,
    TAction,
    THistory,
    TSerialized,
    TPersisted,
    TSelection,
    TImportInput,
    TDirtyState
  >,
): EditorConformanceResult;
declare function assertEditorConformanceSuite<
  TDocument,
  TAction,
  THistory = never,
  TSerialized = never,
  TPersisted = never,
  TSelection = never,
  TImportInput = never,
  TDirtyState = never,
>(
  suite: EditorConformanceSuite<
    TDocument,
    TAction,
    THistory,
    TSerialized,
    TPersisted,
    TSelection,
    TImportInput,
    TDirtyState
  >,
): void;

export {
  type EditorConformanceCancelledInteractionCase,
  type EditorConformanceCapability,
  type EditorConformanceDirtyStateAdapter,
  EditorConformanceError,
  type EditorConformanceHistoryAdapter,
  type EditorConformanceImportDiagnostic,
  type EditorConformanceInteractionAdapter,
  type EditorConformanceInvalidImportAdapter,
  type EditorConformanceInvalidImportCase,
  type EditorConformanceInvalidImportResult,
  type EditorConformanceIssue,
  type EditorConformanceMigrationAdapter,
  type EditorConformanceMigrationCase,
  type EditorConformanceNormalizationAdapter,
  type EditorConformanceReadOnlyAdapter,
  type EditorConformanceResult,
  type EditorConformanceRoundtripAdapter,
  type EditorConformanceRoundtripCase,
  type EditorConformanceSuite,
  assertEditorConformanceSuite,
  checkEditorConformanceSuite,
};
```

## constraints.d.ts

```ts
import { EditorEntityId } from "./entities.js";
import { EditorParseIssue } from "./serialization.js";

type EditorConstraintIssueOptions = {
  entityId?: EditorEntityId;
  message: string;
  path?: string;
};
declare function createEditorConstraintIssue(
  options: EditorConstraintIssueOptions,
): EditorParseIssue;
declare function validateEditorEntityIssues<TEntity>(
  entities: readonly TEntity[],
  validate: (entity: TEntity) => readonly EditorParseIssue[],
): readonly EditorParseIssue[];

export {
  type EditorConstraintIssueOptions,
  createEditorConstraintIssue,
  validateEditorEntityIssues,
};
```

## controller-types-[hash].d.ts

```ts
import { EditorStorageAdapter } from "./browser.js";
import { a as EditorRuntimeSelection, b as EditorRuntimeState } from "./types-[hash].js";
import { EditorTelemetry } from "./telemetry.js";

type EditorRevisionToken = string | number;
type EditorPersistenceStatus = "idle" | "loading" | "loaded" | "saving" | "saved" | "error";
type EditorPersistenceOperation = "load" | "save";
type EditorPersistenceState = {
  status: EditorPersistenceStatus;
  operation: EditorPersistenceOperation | null;
  error: unknown | null;
  loadedAt: string | null;
  savedAt: string | null;
  savedRevision: number | null;
  savingRevision: number | null;
  revisionToken?: EditorRevisionToken | null;
  conflict?: EditorPersistenceConflictError | null;
};
type EditorPersistenceErrorContext = {
  operation: EditorPersistenceOperation;
  revision?: number;
};
type EditorPersistenceClock = () => string;
type EditorPersistenceEvent =
  | {
      type: "load-start";
      revision: number;
    }
  | {
      type: "load-success";
      revision: number;
      loadedAt: string;
    }
  | {
      type: "load-error";
      error: unknown;
    }
  | {
      type: "save-start";
      revision: number;
    }
  | {
      type: "save-success";
      revision: number;
      savedAt: string;
    }
  | {
      type: "save-error";
      revision: number;
      error: unknown;
    }
  | {
      type: "save-conflict";
      revision: number;
      error: EditorPersistenceConflictError;
    }
  | {
      type: "revision-token-updated";
      revisionToken: EditorRevisionToken | null;
    }
  | {
      type: "save-skipped";
      revision: number;
      reason: "clean" | "blocked" | "in-flight";
    };
type EditorPersistenceEventHandler = (event: EditorPersistenceEvent) => void;
type LoadEditorRuntimePersistenceOptions<TDocument, TSelection = unknown> = {
  fallback?: TDocument;
  selection?: EditorRuntimeSelection<TSelection>;
  now?: EditorPersistenceClock;
  onError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
  onEvent?: EditorPersistenceEventHandler;
};
type LoadEditorRuntimePersistenceResult<TDocument, TSelection = unknown> = {
  runtime: EditorRuntimeState<TDocument, TSelection>;
  persistence: EditorPersistenceState;
};
type SaveEditorRuntimePersistenceOptions = {
  force?: boolean;
  now?: EditorPersistenceClock;
  onError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
  onEvent?: EditorPersistenceEventHandler;
};
type SaveEditorRuntimePersistenceResult<TDocument, TSelection = unknown> = {
  runtime: EditorRuntimeState<TDocument, TSelection>;
  persistence: EditorPersistenceState;
  saved: boolean;
  revision: number;
};
type EditorPersistedDocument<TDocument> = {
  document: TDocument;
  revisionToken?: EditorRevisionToken | null;
  metadata?: Record<string, unknown>;
};
declare class EditorPersistenceConflictError extends Error {
  readonly local: EditorPersistedDocument<unknown>;
  readonly remote?: EditorPersistedDocument<unknown>;
  constructor(
    message: string,
    options: {
      local: EditorPersistedDocument<unknown>;
      remote?: EditorPersistedDocument<unknown>;
    },
  );
}

type EditorConflictStorageAdapter<TDocument> = {
  load: () =>
    | EditorPersistedDocument<TDocument>
    | null
    | Promise<EditorPersistedDocument<TDocument> | null>;
  save: (
    value: EditorPersistedDocument<TDocument>,
  ) => EditorPersistedDocument<TDocument> | Promise<EditorPersistedDocument<TDocument>>;
};
type LoadEditorRuntimeConflictPersistenceOptions<
  TDocument,
  TSelection = unknown,
> = LoadEditorRuntimePersistenceOptions<TDocument, TSelection>;
type LoadEditorRuntimeConflictPersistenceResult<
  TDocument,
  TSelection = unknown,
> = LoadEditorRuntimePersistenceResult<TDocument, TSelection>;
type SaveEditorRuntimeConflictPersistenceOptions = SaveEditorRuntimePersistenceOptions & {
  revisionToken?: EditorRevisionToken | null;
};
type SaveEditorRuntimeConflictPersistenceResult<
  TDocument,
  TSelection = unknown,
> = SaveEditorRuntimePersistenceResult<TDocument, TSelection>;

type EditorAutosaveRetryOptions = {
  attempts?: number;
  delayMs?: number;
};
type EditorAutosaveOptions = {
  delayMs?: number;
  retry?: EditorAutosaveRetryOptions;
  saveLatest?: boolean;
};
type NormalizedEditorAutosaveOptions = {
  delayMs: number;
  enabled: boolean;
  retryAttempts: number;
  retryDelayMs: number;
  saveLatest: boolean;
};
type EditorPersistenceTimer = unknown;
type EditorPersistenceScheduler = {
  setTimeout: (callback: () => void, delayMs: number) => EditorPersistenceTimer;
  clearTimeout: (timer: EditorPersistenceTimer) => void;
};
type EditorRuntimeStateUpdater<TDocument, TSelection = unknown> =
  | EditorRuntimeState<TDocument, TSelection>
  | ((
      runtime: EditorRuntimeState<TDocument, TSelection>,
    ) => EditorRuntimeState<TDocument, TSelection>);
type EditorPersistenceStateUpdater =
  | EditorPersistenceState
  | ((persistence: EditorPersistenceState) => EditorPersistenceState);
type EditorRuntimePersistenceControllerOptions<TDocument, TSelection = unknown> = {
  getRuntime: () => EditorRuntimeState<TDocument, TSelection>;
  setRuntime: (updater: EditorRuntimeStateUpdater<TDocument, TSelection>) => void;
  getPersistence: () => EditorPersistenceState;
  setPersistence: (updater: EditorPersistenceStateUpdater) => void;
  storage: EditorStorageAdapter<TDocument>;
  autosave?: boolean | EditorAutosaveOptions;
  canSave?: (runtime: EditorRuntimeState<TDocument, TSelection>) => boolean;
  now?: () => string;
  onError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
  onEvent?: EditorPersistenceEventHandler;
  scheduler?: EditorPersistenceScheduler;
  /** Opt-in telemetry for load, save and autosave outcomes and latency. */
  telemetry?: EditorTelemetry;
};
type EditorRuntimeConflictPersistenceControllerOptions<TDocument, TSelection = unknown> = Omit<
  EditorRuntimePersistenceControllerOptions<TDocument, TSelection>,
  "storage"
> & {
  storage: EditorConflictStorageAdapter<TDocument>;
};
type EditorRuntimePersistenceController<TDocument, TSelection = unknown> = {
  load: () => Promise<void>;
  save: (options?: { force?: boolean }) => Promise<boolean>;
  notifyRuntimeChanged: () => void;
  /** Drops a scheduled autosave without saving; the runtime stays dirty. */
  cancelAutosave: () => void;
  updateOptions: (
    options: Partial<
      | EditorRuntimePersistenceControllerOptions<TDocument, TSelection>
      | EditorRuntimeConflictPersistenceControllerOptions<TDocument, TSelection>
    >,
  ) => void;
  dispose: () => void;
};
declare function normalizeEditorAutosaveOptions(
  autosave: boolean | EditorAutosaveOptions | undefined,
): NormalizedEditorAutosaveOptions;

export {
  type EditorAutosaveOptions as E,
  type LoadEditorRuntimeConflictPersistenceOptions as L,
  type NormalizedEditorAutosaveOptions as N,
  type SaveEditorRuntimeConflictPersistenceOptions as S,
  type EditorAutosaveRetryOptions as a,
  type EditorConflictStorageAdapter as b,
  type EditorPersistedDocument as c,
  type EditorPersistenceClock as d,
  EditorPersistenceConflictError as e,
  type EditorPersistenceErrorContext as f,
  type EditorPersistenceEvent as g,
  type EditorPersistenceEventHandler as h,
  type EditorPersistenceOperation as i,
  type EditorPersistenceScheduler as j,
  type EditorPersistenceState as k,
  type EditorPersistenceStateUpdater as l,
  type EditorPersistenceStatus as m,
  type EditorPersistenceTimer as n,
  type EditorRevisionToken as o,
  type EditorRuntimeConflictPersistenceControllerOptions as p,
  type EditorRuntimePersistenceController as q,
  type EditorRuntimePersistenceControllerOptions as r,
  type EditorRuntimeStateUpdater as s,
  type LoadEditorRuntimeConflictPersistenceResult as t,
  type LoadEditorRuntimePersistenceOptions as u,
  type LoadEditorRuntimePersistenceResult as v,
  type SaveEditorRuntimeConflictPersistenceResult as w,
  type SaveEditorRuntimePersistenceOptions as x,
  type SaveEditorRuntimePersistenceResult as y,
  normalizeEditorAutosaveOptions as z,
};
```

## entities.d.ts

```ts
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
declare function createEditorEntityDocument<TEntity extends EditorEntityBase>(
  entities: readonly TEntity[],
  rootIds?: readonly EditorEntityId[],
): EditorEntityDocument<TEntity>;
declare function getEditorEntity<TEntity extends EditorEntityBase>(
  document: EditorEntityDocument<TEntity>,
  id: EditorEntityId,
): TEntity | null;
declare function isEditorEntityId(id: unknown): id is EditorEntityId;
declare function createUniqueEditorId(
  baseId: string,
  existingIds: ReadonlySet<string> | readonly string[],
  options?: CreateUniqueEditorIdOptions,
): EditorEntityId;
declare function createIncrementingEditorIdFactory(options?: { prefix?: string }): EditorIdFactory;

export {
  type CreateUniqueEditorIdOptions,
  type EditorBounds,
  type EditorEntityBase,
  type EditorEntityBoundsAdapter,
  type EditorEntityDocument,
  type EditorEntityId,
  type EditorIdFactory,
  type EditorPoint,
  type EditorSize,
  createEditorEntityDocument,
  createIncrementingEditorIdFactory,
  createUniqueEditorId,
  getEditorEntity,
  isEditorEntityId,
};
```

## history.d.ts

```ts
declare const defaultEditorHistoryLimit = 100;
/** The selection when an edit was made (undo restores it) and right after it (redo restores it). */
type EditorSnapshotHistorySelection<TSelection> = {
  readonly before: TSelection;
  readonly after: TSelection;
};
/**
 * Whole-document undo/redo stacks.
 *
 * The optional fields are plain JSON-safe data and appear only when a caller uses the matching
 * commit options: selections per entry (`selectionBefore` / `selectionAfter`) and a gesture in
 * progress (`transient`).
 */
type EditorSnapshotHistory<TDocument, TSelection = unknown> = {
  readonly past: readonly TDocument[];
  readonly present: TDocument;
  readonly future: readonly TDocument[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  /**
   * The selection around each undoable entry, aligned with `past`: entry `i` belongs to the edit
   * that replaced `past[i]`. `null` (or a missing leading entry) records no selection.
   */
  readonly pastSelections?: readonly (EditorSnapshotHistorySelection<TSelection> | null)[];
  /** The selection around each redoable entry, aligned with `future`. */
  readonly futureSelections?: readonly (EditorSnapshotHistorySelection<TSelection> | null)[];
  /**
   * The selection that goes with `present`: the entry's `after` once committed or redone, the
   * undone entry's `before` once undone. Absent when the latest step recorded none; editors then
   * keep their current selection. Stored as given: editors prune ids to the document they show.
   */
  readonly selection?: TSelection;
  /**
   * While `present` shows transient frames of a gesture in progress, such as a drag: the document
   * before its first frame. The next commit without `transient` ends the gesture.
   */
  readonly gestureStart?: TDocument;
};
/**
 * A history as the snapshot history functions accept it. `canUndo` and `canRedo` are derived from
 * `past` and `future`, so a history stored without them is still accepted; every returned history
 * carries them.
 */
type EditorSnapshotHistoryInput<TDocument, TSelection = unknown> = Omit<
  EditorSnapshotHistory<TDocument, TSelection>,
  "canUndo" | "canRedo"
> & {
  readonly canUndo?: boolean;
  readonly canRedo?: boolean;
};
/**
 * Options for whole-document snapshot history.
 *
 * Use `normalize` to canonicalize documents before storage, `equals` to skip equivalent commits,
 * and `limit` to bound the number of undo snapshots retained. Use `withView` when the document
 * carries view state, such as a viewport, that must never become an undo step.
 */
type EditorSnapshotHistoryOptions<TDocument> = {
  limit?: number;
  normalize?: (document: TDocument) => TDocument;
  equals?: (left: TDocument, right: TDocument) => boolean;
  /**
   * Returns `document` carrying the view state of `viewSource` (for example its viewport), and
   * should return `document` itself when the views already match. With it, a commit that changes
   * only view state updates `present` without adding an entry, and undo and redo keep the current
   * view instead of restoring the view stored with the entry. Pair it with a structural `equals`
   * (such as `createStableEditorJsonEquals`), since it usually returns a new object.
   */
  withView?: (document: TDocument, viewSource: TDocument) => TDocument;
};
/** Options for one snapshot history commit. */
type EditorSnapshotHistoryCommitOptions<
  TDocument,
  TSelection = unknown,
> = EditorSnapshotHistoryOptions<TDocument> & {
  /**
   * The selection before the edit, restored by undo. Defaults to `selectionAfter`. A selection
   * change alone never adds an entry.
   */
  selectionBefore?: TSelection;
  /** The selection after the edit, restored by redo. Defaults to `selectionBefore`. */
  selectionAfter?: TSelection;
  /**
   * Shows the document as a transient frame of a gesture in progress without adding an entry.
   * The next commit without `transient` ends the gesture as one entry from the document before
   * its first frame, or as none when the gesture ends where it began. Redo stays available until
   * the gesture ends with an entry.
   */
  transient?: boolean;
};
declare function createEditorSnapshotHistory<TDocument, TSelection = unknown>(
  document: TDocument,
  options?: EditorSnapshotHistoryOptions<TDocument>,
): EditorSnapshotHistory<TDocument, TSelection>;
declare function commitEditorSnapshotHistory<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  document: TDocument,
  options?: EditorSnapshotHistoryCommitOptions<TDocument, TSelection>,
): EditorSnapshotHistory<TDocument, TSelection>;
/**
 * Replaces the selection recorded after the latest entry, for editors that learn the selection an
 * edit produced only after committing its document. Never adds an entry.
 */
declare function recordEditorSnapshotHistorySelectionAfter<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  selection: TSelection,
): EditorSnapshotHistory<TDocument, TSelection>;
/**
 * Restores the previous entry. A gesture in progress is dropped first: its transient frames never
 * reach the redo stack. With `withView`, the current view is kept.
 */
declare function undoEditorSnapshotHistory<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  options?: EditorSnapshotHistoryOptions<TDocument>,
): EditorSnapshotHistory<TDocument, TSelection>;
/**
 * Restores the next entry. A gesture in progress is dropped first. With `withView`, the current
 * view is kept.
 */
declare function redoEditorSnapshotHistory<TDocument, TSelection = unknown>(
  history: EditorSnapshotHistoryInput<TDocument, TSelection>,
  options?: EditorSnapshotHistoryOptions<TDocument>,
): EditorSnapshotHistory<TDocument, TSelection>;
declare function resetEditorSnapshotHistory<TDocument, TSelection = unknown>(
  document: TDocument,
  options?: EditorSnapshotHistoryOptions<TDocument>,
): EditorSnapshotHistory<TDocument, TSelection>;
declare function canUndoEditorHistory<TDocument>(
  history: EditorSnapshotHistoryInput<TDocument, unknown>,
): boolean;
declare function canRedoEditorHistory<TDocument>(
  history: EditorSnapshotHistoryInput<TDocument, unknown>,
): boolean;
type EditorTransaction<TDocument, TSelection = unknown> = {
  readonly id: string;
  readonly label?: string;
  readonly mergeKey?: string;
  readonly before: TDocument;
  readonly after: TDocument;
  readonly selectionBefore?: TSelection;
  readonly selectionAfter?: TSelection;
};
/**
 * Undo/redo stacks for semantic editor transactions.
 *
 * Transaction history is useful when each operation has explicit before/after document state,
 * optional selection restoration, and an id or label that can be exposed in UI.
 */
type EditorTransactionHistory<TDocument, TSelection = unknown> = {
  readonly undoStack: readonly EditorTransaction<TDocument, TSelection>[];
  readonly redoStack: readonly EditorTransaction<TDocument, TSelection>[];
};
type EditorTransactionHistoryResult<TDocument, TSelection = unknown> = {
  readonly history: EditorTransactionHistory<TDocument, TSelection>;
  readonly document?: TDocument;
  readonly selection?: TSelection;
  readonly transaction?: EditorTransaction<TDocument, TSelection>;
};
declare function createEditorTransactionHistory<
  TDocument,
  TSelection = unknown,
>(): EditorTransactionHistory<TDocument, TSelection>;
declare function pushEditorTransactionHistory<TDocument, TSelection = unknown>(
  history: EditorTransactionHistory<TDocument, TSelection>,
  transaction: EditorTransaction<TDocument, TSelection>,
  options?: {
    limit?: number;
  },
): EditorTransactionHistory<TDocument, TSelection>;
declare function undoEditorTransactionHistory<TDocument, TSelection = unknown>(
  history: EditorTransactionHistory<TDocument, TSelection>,
  fallbackSelection?: TSelection,
): EditorTransactionHistoryResult<TDocument, TSelection>;
declare function redoEditorTransactionHistory<TDocument, TSelection = unknown>(
  history: EditorTransactionHistory<TDocument, TSelection>,
  fallbackSelection?: TSelection,
): EditorTransactionHistoryResult<TDocument, TSelection>;

export {
  type EditorSnapshotHistory,
  type EditorSnapshotHistoryCommitOptions,
  type EditorSnapshotHistoryInput,
  type EditorSnapshotHistoryOptions,
  type EditorSnapshotHistorySelection,
  type EditorTransaction,
  type EditorTransactionHistory,
  type EditorTransactionHistoryResult,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  createEditorTransactionHistory,
  defaultEditorHistoryLimit,
  pushEditorTransactionHistory,
  recordEditorSnapshotHistorySelectionAfter,
  redoEditorSnapshotHistory,
  redoEditorTransactionHistory,
  resetEditorSnapshotHistory,
  undoEditorSnapshotHistory,
  undoEditorTransactionHistory,
};
```

## hotkeys.d.ts

```ts
/** The keyboard a shortcut label is written for. `apple` covers macOS, iPadOS and iOS. */
type EditorShortcutPlatform = "apple" | "windows" | "linux";
type EditorShortcutLabelOptions = {
  /**
   * The keyboard to write for. Defaults to the reader's own, from `getEditorShortcutPlatform()`.
   * Pass it when the label is rendered on a server, which cannot know the reader's keyboard.
   */
  platform?: EditorShortcutPlatform;
};
/**
 * The keyboard of the reader's device. Phones without a known name, and environments without a
 * `navigator`, count as `linux`, whose labels are plain words.
 */
declare function getEditorShortcutPlatform(): EditorShortcutPlatform;
/**
 * Writes a shortcut such as `Mod+Shift+D` the way the reader's platform does: `⇧⌘D` on Apple
 * keyboards, `Ctrl+Shift+D` elsewhere. The result is for display only. Store and match the
 * `Mod+…` form.
 */
declare function formatEditorShortcutLabel(
  shortcut: string,
  options?: EditorShortcutLabelOptions,
): string;
/**
 * The same shortcut in words for screen readers, which skip or misread symbols: `Shift Command D`
 * on Apple keyboards, `Control Shift D` elsewhere.
 */
declare function formatEditorShortcutSpokenLabel(
  shortcut: string,
  options?: EditorShortcutLabelOptions,
): string;

type EditorHotkeyEvent = Pick<
  KeyboardEvent,
  "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey" | "target"
>;
type EditorHotkeyMap<TId extends string> = Record<TId, readonly string[]>;
/**
 * A command that can be rendered in UI and optionally invoked from one or more hotkeys.
 *
 * Command ids should be stable because other APIs use them for hotkey maps, conflict detection,
 * and persisted user preferences.
 */
type EditorCommandDefinition<TId extends string> = {
  id: TId;
  label: string;
  hotkeys?: readonly string[];
  disabled?: boolean;
  run?: (event: EditorHotkeyEvent) => void | Promise<void>;
};
type EditorParsedHotkey = {
  alt: boolean;
  ctrl: boolean;
  key: string;
  meta: boolean;
  mod: boolean;
  shift: boolean;
};
declare function matchesEditorHotkey(event: EditorHotkeyEvent, hotkey: string): boolean;
declare function isEditorEditableTarget(target: EventTarget | null): boolean;
/**
 * The shortcut to store for a key press, in the `Mod+…` form. `matchesEditorHotkey` accepts it for
 * the same key press. Keys whose character the form cannot hold are stored under a name: `Plus`
 * and `Space`.
 *
 * Returns `null` for a press that is not a shortcut: a modifier key on its own.
 */
declare function getEditorHotkeyFromKeyboardEvent(event: EditorHotkeyEvent): string | null;
declare function resolveEditorHotkeys<TId extends string>(
  defaults: EditorHotkeyMap<TId>,
  overrides?: Partial<EditorHotkeyMap<TId>>,
): EditorHotkeyMap<TId>;
declare function getEditorHotkeyConflicts<TId extends string>(
  id: TId,
  hotkey: string,
  hotkeys: EditorHotkeyMap<TId>,
  definitions?: readonly EditorCommandDefinition<TId>[],
): TId[];
declare function isEditorHotkeyValid(hotkey: string): boolean;
declare function parseEditorHotkey(hotkey: string): EditorParsedHotkey | null;

export {
  type EditorCommandDefinition,
  type EditorHotkeyEvent,
  type EditorHotkeyMap,
  type EditorParsedHotkey,
  type EditorShortcutLabelOptions,
  type EditorShortcutPlatform,
  formatEditorShortcutLabel,
  formatEditorShortcutSpokenLabel,
  getEditorHotkeyConflicts,
  getEditorHotkeyFromKeyboardEvent,
  getEditorShortcutPlatform,
  isEditorEditableTarget,
  isEditorHotkeyValid,
  matchesEditorHotkey,
  parseEditorHotkey,
  resolveEditorHotkeys,
};
```

## index.d.ts

```ts
export {
  EditorAspectContext,
  EditorAspectDefinition,
  EditorAspectSnapshot,
  EditorChangeOrigin,
  EditorResolvedAspect,
  ResolveEditorAspectsOptions,
  createEditorAspect,
  getEditorResolvedAspect,
  resolveEditorAspects,
} from "./aspects.js";
export {
  DownloadEditorJsonOptions,
  EditorBrowserErrorContext,
  EditorBrowserErrorHandler,
  EditorClipboardAdapter,
  EditorClipboardFallback,
  EditorClipboardJsonOptions,
  EditorDownloadAdapter,
  EditorStorageAdapter,
  LoadEditorStorageOptions,
  LocalStorageEditorStorageOptions,
  ReadEditorJsonFileOptions,
  SaveEditorStorageOptions,
  createBrowserClipboardAdapter,
  createBrowserDownloadAdapter,
  createLocalStorageEditorStorage,
  downloadEditorJson,
  ensureEditorJsonFilename,
  loadEditorStorage,
  readEditorClipboardJson,
  readEditorJsonFile,
  saveEditorStorage,
  writeEditorClipboardJson,
} from "./browser.js";
export {
  CreateEditorCommandsOptions,
  EditorCommandContext,
  EditorCommandDiagnostic,
  EditorCommandFactoryDefinition,
  EditorCommandRuntime,
  EditorCommandRuntimeEvent,
  EditorCommandRuntimeIgnoredReason,
  EditorCommandRuntimeMatch,
  EditorCommandRuntimeOptions,
  EditorCommandRuntimeRunResult,
  EditorContextualCommandDefinition,
  EditorResolvedCommandDefinition,
  EditorSnapshotHistoryCommandId,
  EditorSnapshotHistoryCommandRunContext,
  EditorSnapshotHistoryCommandsOptions,
  createEditorCommandRuntime,
  createEditorCommands,
  createEditorSnapshotHistoryCommands,
  defaultEditorSnapshotHistoryCommandHotkeys,
  defaultEditorSnapshotHistoryCommandLabels,
  getEditorCommandDiagnostics,
  getRunnableEditorCommands,
  resolveEditorCommands,
} from "./commands.js";
export {
  EditorConstraintIssueOptions,
  createEditorConstraintIssue,
  validateEditorEntityIssues,
} from "./constraints.js";
export {
  CreateUniqueEditorIdOptions,
  EditorBounds,
  EditorEntityBase,
  EditorEntityBoundsAdapter,
  EditorEntityDocument,
  EditorEntityId,
  EditorIdFactory,
  EditorPoint,
  EditorSize,
  createEditorEntityDocument,
  createIncrementingEditorIdFactory,
  createUniqueEditorId,
  getEditorEntity,
  isEditorEntityId,
} from "./entities.js";
export {
  EditorSnapshotHistory,
  EditorSnapshotHistoryCommitOptions,
  EditorSnapshotHistoryInput,
  EditorSnapshotHistoryOptions,
  EditorSnapshotHistorySelection,
  EditorTransaction,
  EditorTransactionHistory,
  EditorTransactionHistoryResult,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  createEditorTransactionHistory,
  defaultEditorHistoryLimit,
  pushEditorTransactionHistory,
  recordEditorSnapshotHistorySelectionAfter,
  redoEditorSnapshotHistory,
  redoEditorTransactionHistory,
  resetEditorSnapshotHistory,
  undoEditorSnapshotHistory,
  undoEditorTransactionHistory,
} from "./history.js";
export {
  EditorCommandDefinition,
  EditorHotkeyEvent,
  EditorHotkeyMap,
  EditorParsedHotkey,
  EditorShortcutLabelOptions,
  EditorShortcutPlatform,
  formatEditorShortcutLabel,
  formatEditorShortcutSpokenLabel,
  getEditorHotkeyConflicts,
  getEditorHotkeyFromKeyboardEvent,
  getEditorShortcutPlatform,
  isEditorEditableTarget,
  isEditorHotkeyValid,
  matchesEditorHotkey,
  parseEditorHotkey,
  resolveEditorHotkeys,
} from "./hotkeys.js";
export {
  EditorEntityIndexes,
  createEditorEntityIndexes,
  groupEditorValidationIssuesByEntityId,
} from "./indexes.js";
export {
  EditorInteractionSession,
  beginEditorInteraction,
  cancelEditorInteraction,
  commitEditorInteraction,
  commitEditorInteractionOperation,
  createEditorInteractionSession,
  isEditorInteractionActive,
  updateEditorInteractionPreview,
} from "./interaction.js";
export {
  EditorJsonObject,
  EditorJsonPrimitive,
  EditorJsonValue,
  createStableEditorJsonEquals,
  isEditorRecord,
  sortEditorJsonValue,
  stableEditorJsonFingerprint,
  stableEditorJsonStringify,
} from "./json.js";
export {
  A as ApplyEditorInteractionOperationOptions,
  a as ApplyEditorOperationOptions,
  E as EditorOperation,
  b as EditorOperationLogAdapter,
  c as EditorOperationLogMigration,
  d as EditorOperationLogMigrations,
  e as EditorOperationPreflightContext,
  f as EditorOperationPreflightIssue,
  g as EditorOperationRuntimeCommandId,
  h as EditorOperationRuntimeCommandsOptions,
  i as EditorOperationRuntimeOptions,
  j as EditorOperationRuntimeState,
  R as ReadEditorOperationLogOptions,
  k as ReplaceEditorOperationRuntimeCoreStateOptions,
  S as SerializedEditorOperation,
  l as SerializedEditorOperationLog,
} from "./types-[hash].js";
export {
  applyEditorInteractionOperation,
  applyEditorOperation,
  createEditorOperationRuntime,
  createEditorOperationRuntimeCommands,
  defaultEditorOperationRuntimeCommandHotkeys,
  defaultEditorOperationRuntimeCommandLabels,
  migrateEditorOperationLog,
  readEditorOperationLog,
  redoEditorOperationRuntime,
  replaceEditorOperationRuntimeCoreState,
  serializeEditorOperationLog,
  undoEditorOperationRuntime,
} from "./operations.js";
export {
  E as EditorAutosaveOptions,
  a as EditorAutosaveRetryOptions,
  b as EditorConflictStorageAdapter,
  c as EditorPersistedDocument,
  d as EditorPersistenceClock,
  e as EditorPersistenceConflictError,
  f as EditorPersistenceErrorContext,
  g as EditorPersistenceEvent,
  h as EditorPersistenceEventHandler,
  i as EditorPersistenceOperation,
  j as EditorPersistenceScheduler,
  k as EditorPersistenceState,
  l as EditorPersistenceStateUpdater,
  m as EditorPersistenceStatus,
  n as EditorPersistenceTimer,
  o as EditorRevisionToken,
  p as EditorRuntimeConflictPersistenceControllerOptions,
  q as EditorRuntimePersistenceController,
  r as EditorRuntimePersistenceControllerOptions,
  s as EditorRuntimeStateUpdater,
  L as LoadEditorRuntimeConflictPersistenceOptions,
  t as LoadEditorRuntimeConflictPersistenceResult,
  u as LoadEditorRuntimePersistenceOptions,
  v as LoadEditorRuntimePersistenceResult,
  N as NormalizedEditorAutosaveOptions,
  S as SaveEditorRuntimeConflictPersistenceOptions,
  w as SaveEditorRuntimeConflictPersistenceResult,
  x as SaveEditorRuntimePersistenceOptions,
  y as SaveEditorRuntimePersistenceResult,
  z as normalizeEditorAutosaveOptions,
} from "./controller-types-[hash].js";
export {
  clearEditorPersistenceConflict,
  createEditorPersistenceState,
  createEditorRuntimeConflictPersistenceController,
  createEditorRuntimePersistenceController,
  loadEditorRuntimeConflictPersistence,
  loadEditorRuntimePersistence,
  saveEditorRuntimeConflictPersistence,
  saveEditorRuntimePersistence,
} from "./persistence.js";
export {
  ApplyEditorPatchOptions,
  DiffEditorJsonOptions,
  EditorPatch,
  EditorPatchOperation,
  EditorPatchPath,
  applyEditorPatch,
  diffEditorJson,
  invertEditorPatch,
  isEditorPatchEmpty,
} from "./patches.js";
export {
  EditorPlugin,
  EditorPluginDiagnostic,
  EditorPluginRegistry,
  createEditorPluginRegistry,
  getEditorPluginDiagnostics,
  resolveEditorPluginCommands,
  resolveEditorPluginRuntimeOptions,
} from "./plugins.js";
export {
  C as CommitEditorRuntimeOptions,
  E as EditorRuntimeOptions,
  a as EditorRuntimeSelection,
  b as EditorRuntimeState,
  c as EditorRuntimeStatus,
  d as EditorRuntimeUpdate,
  e as EditorRuntimeUpdateContext,
  f as EditorRuntimeValidationIssue,
  g as EditorRuntimeValidator,
  R as ResetEditorRuntimeOptions,
} from "./types-[hash].js";
export {
  EditorDocumentIoCommandId,
  EditorDocumentIoCommandsOptions,
  EditorRuntimeCommandId,
  EditorRuntimeCommandsOptions,
  commitEditorRuntime,
  createEditorDocumentIoCommands,
  createEditorRuntime,
  createEditorRuntimeCommands,
  defaultEditorDocumentIoCommandHotkeys,
  defaultEditorDocumentIoCommandLabels,
  defaultEditorRuntimeCommandHotkeys,
  defaultEditorRuntimeCommandLabels,
  markEditorRuntimeSaved,
  redoEditorRuntime,
  resetEditorRuntime,
  setEditorRuntimeSelection,
  undoEditorRuntime,
  validateEditorRuntime,
} from "./runtime.js";
export {
  EditorSelection,
  addEditorEntityToSelection,
  createEditorEntitySelection,
  editorSelectionFromTreeNode,
  emptyEditorSelection,
  getEditorSelectedEntityIds,
  getEditorSelectionPrimaryEntityId,
  getEditorSelectionTreeNodeId,
  isEditorEntitySelected,
  normalizeEditorSelection,
  removeEditorEntityFromSelection,
  toggleEditorEntitySelection,
} from "./selection.js";
export {
  EditorDocumentAdapter,
  EditorDocumentMigration,
  EditorDocumentMigrations,
  EditorInputNonEmptyPolicy,
  EditorInputReadOptions,
  EditorInputStringReadOptions,
  EditorJsonParseError,
  EditorMigrationError,
  EditorParseIssue,
  ReadEditorDocumentOptions,
  SerializeEditorDocumentOptions,
  SerializedEditorDocument,
  joinEditorParsePath,
  migrateEditorDocument,
  parseEditorDocumentJson,
  readEditorDocument,
  readOptionalEditorInput,
  requireEditorArray,
  requireEditorBoolean,
  requireEditorFiniteNumber,
  requireEditorRecord,
  requireEditorString,
  requireEditorStringArray,
  serializeEditorDocument,
  throwEditorParseIssue,
} from "./serialization.js";
export {
  EditorTelemetry,
  EditorTelemetryEmitOptions,
  EditorTelemetryEvent,
  EditorTelemetryEventMap,
  EditorTelemetryEventName,
  EditorTelemetryIssueCounts,
  EditorTelemetryOptions,
  EditorTelemetryProcessor,
  EditorTelemetrySink,
  countEditorTelemetryIssues,
  createEditorTelemetry,
  createEditorTelemetryRecorder,
  editorTelemetrySchemaVersion,
  emitEditorTelemetry,
  enrichEditorTelemetry,
  filterEditorTelemetry,
  getEditorTelemetryErrorName,
  noopEditorTelemetrySink,
  sampleEditorTelemetry,
} from "./telemetry.js";
export {
  EditorAdapterCheckIssue,
  EditorAdapterCheckResult,
  EditorAdapterCheckSeverity,
  EditorAdapterContractError,
  EditorDocumentAdapterCheckCase,
  EditorOperationLogAdapterCheckCase,
  assertEditorDocumentAdapter,
  assertEditorOperationLogAdapter,
  checkEditorDocumentAdapter,
  checkEditorOperationLogAdapter,
} from "./testing.js";
export {
  EditorTreeAdapter,
  EditorTreeItem,
  EditorTreeItemWindow,
  EditorTreeNode,
  EditorTreeNodeId,
  EditorTreeNodePath,
  EditorTreePath,
  EditorTreePathSegment,
  EditorTreeProjection,
  EditorTreeState,
  ProjectEditorTreeOptions,
  collapseEditorTreeNode,
  createEditorTreeState,
  expandEditorTreeAncestors,
  expandEditorTreeNode,
  getEditorTreeNodePath,
  projectEditorTree,
  selectAndRevealEditorTreeNode,
  selectEditorTreeNode,
  toggleEditorTreeNode,
  windowEditorTreeItems,
} from "./tree.js";
export {
  EditorSnapResult,
  EditorSnapTarget,
  EditorViewportClamp,
  EditorViewportState,
  FitEditorBoundsOptions,
  createEditorViewportState,
  doEditorBoundsIntersect,
  editorPointToScreenPoint,
  fitEditorBoundsInViewport,
  panEditorViewport,
  revealEditorBounds,
  screenPointToEditorPoint,
  snapEditorPoint,
  snapEditorValue,
  unionEditorBounds,
  zoomEditorViewportAtPoint,
} from "./viewport.js";
```

## indexes.d.ts

```ts
import { EditorEntityBase, EditorEntityId, EditorEntityDocument } from "./entities.js";
import { EditorParseIssue } from "./serialization.js";

type EditorEntityIndexes<TEntity extends EditorEntityBase = EditorEntityBase> = {
  entitiesById: ReadonlyMap<EditorEntityId, TEntity>;
  childrenByParentId: ReadonlyMap<EditorEntityId | null, readonly TEntity[]>;
  parentByChildId: ReadonlyMap<EditorEntityId, EditorEntityId | null>;
  orderedRootIds: readonly EditorEntityId[];
};
declare function createEditorEntityIndexes<TEntity extends EditorEntityBase>(
  document: EditorEntityDocument<TEntity>,
): EditorEntityIndexes<TEntity>;
declare function groupEditorValidationIssuesByEntityId(
  issues: readonly EditorParseIssue[],
): ReadonlyMap<EditorEntityId, readonly EditorParseIssue[]>;

export {
  type EditorEntityIndexes,
  createEditorEntityIndexes,
  groupEditorValidationIssuesByEntityId,
};
```

## interaction.d.ts

```ts
import { j as EditorOperationRuntimeState, E as EditorOperation } from "./types-[hash].js";
import "./aspects.js";
import "./hotkeys.js";
import "./history.js";
import "./types-[hash].js";
import "./serialization.js";
import "./telemetry.js";

type EditorInteractionSession<TDocument, TInteraction = unknown> = {
  committedDocument: TDocument;
  previewDocument: TDocument;
  state: TInteraction | null;
};
declare function createEditorInteractionSession<TDocument>(
  document: TDocument,
): EditorInteractionSession<TDocument>;
declare function beginEditorInteraction<TDocument, TInteraction>(
  session: EditorInteractionSession<TDocument, unknown>,
  state: TInteraction,
): EditorInteractionSession<TDocument, TInteraction>;
declare function updateEditorInteractionPreview<TDocument, TInteraction>(
  session: EditorInteractionSession<TDocument, TInteraction>,
  previewDocument: TDocument,
): EditorInteractionSession<TDocument, TInteraction>;
declare function cancelEditorInteraction<TDocument>(
  session: EditorInteractionSession<TDocument, unknown>,
): EditorInteractionSession<TDocument>;
declare function commitEditorInteraction<TDocument>(
  session: EditorInteractionSession<TDocument, unknown>,
): EditorInteractionSession<TDocument>;
declare function commitEditorInteractionOperation<TDocument, TSelection = unknown>(
  runtime: EditorOperationRuntimeState<TDocument, TSelection>,
  operation: EditorOperation<TDocument, TSelection>,
): EditorOperationRuntimeState<TDocument, TSelection>;
declare function isEditorInteractionActive(state: unknown | null): boolean;

export {
  type EditorInteractionSession,
  beginEditorInteraction,
  cancelEditorInteraction,
  commitEditorInteraction,
  commitEditorInteractionOperation,
  createEditorInteractionSession,
  isEditorInteractionActive,
  updateEditorInteractionPreview,
};
```

## json.d.ts

```ts
type EditorJsonPrimitive = string | number | boolean | null;
type EditorJsonValue = EditorJsonPrimitive | EditorJsonObject | EditorJsonValue[];
type EditorJsonObject = {
  [key: string]: EditorJsonValue;
};
declare function isEditorRecord(value: unknown): value is Record<string, unknown>;
declare function sortEditorJsonValue(value: unknown): unknown;
declare function stableEditorJsonStringify(value: unknown): string;
declare function stableEditorJsonFingerprint(value: unknown): string;
declare function createStableEditorJsonEquals<T>(): (left: T, right: T) => boolean;

export {
  type EditorJsonObject,
  type EditorJsonPrimitive,
  type EditorJsonValue,
  createStableEditorJsonEquals,
  isEditorRecord,
  sortEditorJsonValue,
  stableEditorJsonFingerprint,
  stableEditorJsonStringify,
};
```

## operations.d.ts

```ts
import {
  j as EditorOperationRuntimeState,
  E as EditorOperation,
  A as ApplyEditorInteractionOperationOptions,
  a as ApplyEditorOperationOptions,
  i as EditorOperationRuntimeOptions,
  k as ReplaceEditorOperationRuntimeCoreStateOptions,
  h as EditorOperationRuntimeCommandsOptions,
  g as EditorOperationRuntimeCommandId,
  b as EditorOperationLogAdapter,
  R as ReadEditorOperationLogOptions,
  S as SerializedEditorOperation,
  l as SerializedEditorOperationLog,
  d as EditorOperationLogMigrations,
} from "./types-[hash].js";
export {
  c as EditorOperationLogMigration,
  e as EditorOperationPreflightContext,
  f as EditorOperationPreflightIssue,
} from "./types-[hash].js";
import { EditorChangeOrigin } from "./aspects.js";
import { b as EditorRuntimeState } from "./types-[hash].js";
import { EditorCommandDefinition, EditorHotkeyMap } from "./hotkeys.js";
import "./history.js";
import "./serialization.js";
import "./telemetry.js";

declare function createEditorOperationRuntime<TDocument, TSelection = unknown>(
  options: EditorOperationRuntimeOptions<TDocument, TSelection>,
): EditorOperationRuntimeState<TDocument, TSelection>;
declare function replaceEditorOperationRuntimeCoreState<TDocument, TSelection = unknown>(
  state: EditorOperationRuntimeState<TDocument, TSelection>,
  runtime: EditorRuntimeState<TDocument, TSelection>,
  options?: ReplaceEditorOperationRuntimeCoreStateOptions,
): EditorOperationRuntimeState<TDocument, TSelection>;
declare function applyEditorOperation<TDocument, TSelection = unknown>(
  state: EditorOperationRuntimeState<TDocument, TSelection>,
  operation: EditorOperation<TDocument, TSelection>,
  options?: ApplyEditorOperationOptions,
): EditorOperationRuntimeState<TDocument, TSelection>;
declare function applyEditorInteractionOperation<TDocument, TSelection = unknown>(
  state: EditorOperationRuntimeState<TDocument, TSelection>,
  operation: EditorOperation<TDocument, TSelection>,
  options?: ApplyEditorInteractionOperationOptions,
): EditorOperationRuntimeState<TDocument, TSelection>;
declare function undoEditorOperationRuntime<TDocument, TSelection = unknown>(
  state: EditorOperationRuntimeState<TDocument, TSelection>,
  options?: {
    origin?: EditorChangeOrigin;
  },
): EditorOperationRuntimeState<TDocument, TSelection>;
declare function redoEditorOperationRuntime<TDocument, TSelection = unknown>(
  state: EditorOperationRuntimeState<TDocument, TSelection>,
  options?: {
    origin?: EditorChangeOrigin;
  },
): EditorOperationRuntimeState<TDocument, TSelection>;

declare const defaultEditorOperationRuntimeCommandHotkeys: EditorHotkeyMap<EditorOperationRuntimeCommandId>;
declare const defaultEditorOperationRuntimeCommandLabels: Record<
  EditorOperationRuntimeCommandId,
  string
>;
declare function createEditorOperationRuntimeCommands<TDocument, TSelection = unknown>(
  options: EditorOperationRuntimeCommandsOptions<TDocument, TSelection>,
): readonly EditorCommandDefinition<EditorOperationRuntimeCommandId>[];

declare function serializeEditorOperationLog<
  TPayload,
  TFormat extends string,
  TVersion extends number | string,
>(
  operations: readonly SerializedEditorOperation<TPayload>[],
  options: {
    format: TFormat;
    schemaVersion: TVersion;
    exportedAt?: string | Date | false;
    metadata?: Record<string, unknown>;
  },
): SerializedEditorOperationLog<TPayload, TFormat, TVersion>;
declare function readEditorOperationLog<TOperation>(
  input: unknown,
  adapter: EditorOperationLogAdapter<TOperation>,
  options?: ReadEditorOperationLogOptions<TOperation>,
): readonly TOperation[];

declare function migrateEditorOperationLog<TOperation>(
  input: unknown,
  adapter: EditorOperationLogAdapter<TOperation>,
  migrations?: EditorOperationLogMigrations<TOperation>,
  seenVersions?: ReadonlySet<string>,
): unknown;

export {
  ApplyEditorInteractionOperationOptions,
  ApplyEditorOperationOptions,
  EditorOperation,
  EditorOperationLogAdapter,
  EditorOperationLogMigrations,
  EditorOperationRuntimeCommandId,
  EditorOperationRuntimeCommandsOptions,
  EditorOperationRuntimeOptions,
  EditorOperationRuntimeState,
  ReadEditorOperationLogOptions,
  ReplaceEditorOperationRuntimeCoreStateOptions,
  SerializedEditorOperation,
  SerializedEditorOperationLog,
  applyEditorInteractionOperation,
  applyEditorOperation,
  createEditorOperationRuntime,
  createEditorOperationRuntimeCommands,
  defaultEditorOperationRuntimeCommandHotkeys,
  defaultEditorOperationRuntimeCommandLabels,
  migrateEditorOperationLog,
  readEditorOperationLog,
  redoEditorOperationRuntime,
  replaceEditorOperationRuntimeCoreState,
  serializeEditorOperationLog,
  undoEditorOperationRuntime,
};
```

## patches.d.ts

```ts
type EditorPatchPath = readonly (string | number)[];
type EditorPatchOperation =
  | {
      op: "add";
      path: EditorPatchPath;
      value: unknown;
    }
  | {
      op: "remove";
      path: EditorPatchPath;
      oldValue?: unknown;
    }
  | {
      op: "replace";
      path: EditorPatchPath;
      value: unknown;
      oldValue?: unknown;
    };
type EditorPatch = readonly EditorPatchOperation[];
type DiffEditorJsonOptions = {
  equals?: (left: unknown, right: unknown) => boolean;
  includeOldValues?: boolean;
};
type ApplyEditorPatchOptions = {
  strict?: boolean;
};
declare function diffEditorJson(
  left: unknown,
  right: unknown,
  options?: DiffEditorJsonOptions,
): EditorPatch;
declare function applyEditorPatch(
  value: unknown,
  patch: EditorPatch,
  options?: ApplyEditorPatchOptions,
): unknown;
declare function invertEditorPatch(patch: EditorPatch): EditorPatch;
declare function isEditorPatchEmpty(patch: EditorPatch): boolean;

export {
  type ApplyEditorPatchOptions,
  type DiffEditorJsonOptions,
  type EditorPatch,
  type EditorPatchOperation,
  type EditorPatchPath,
  applyEditorPatch,
  diffEditorJson,
  invertEditorPatch,
  isEditorPatchEmpty,
};
```

## persistence.d.ts

```ts
import {
  k as EditorPersistenceState,
  b as EditorConflictStorageAdapter,
  L as LoadEditorRuntimeConflictPersistenceOptions,
  t as LoadEditorRuntimeConflictPersistenceResult,
  u as LoadEditorRuntimePersistenceOptions,
  v as LoadEditorRuntimePersistenceResult,
  S as SaveEditorRuntimeConflictPersistenceOptions,
  w as SaveEditorRuntimeConflictPersistenceResult,
  x as SaveEditorRuntimePersistenceOptions,
  y as SaveEditorRuntimePersistenceResult,
  p as EditorRuntimeConflictPersistenceControllerOptions,
  q as EditorRuntimePersistenceController,
  r as EditorRuntimePersistenceControllerOptions,
} from "./controller-types-[hash].js";
export {
  E as EditorAutosaveOptions,
  a as EditorAutosaveRetryOptions,
  c as EditorPersistedDocument,
  d as EditorPersistenceClock,
  e as EditorPersistenceConflictError,
  f as EditorPersistenceErrorContext,
  g as EditorPersistenceEvent,
  h as EditorPersistenceEventHandler,
  i as EditorPersistenceOperation,
  j as EditorPersistenceScheduler,
  l as EditorPersistenceStateUpdater,
  m as EditorPersistenceStatus,
  n as EditorPersistenceTimer,
  o as EditorRevisionToken,
  s as EditorRuntimeStateUpdater,
  N as NormalizedEditorAutosaveOptions,
  z as normalizeEditorAutosaveOptions,
} from "./controller-types-[hash].js";
import { EditorStorageAdapter } from "./browser.js";
import { b as EditorRuntimeState } from "./types-[hash].js";
import "./telemetry.js";
import "./aspects.js";
import "./history.js";
import "./serialization.js";

declare function createEditorPersistenceState(): EditorPersistenceState;
declare function clearEditorPersistenceConflict(
  persistence: EditorPersistenceState,
): EditorPersistenceState;

declare function loadEditorRuntimePersistence<TDocument, TSelection = unknown>(
  runtime: EditorRuntimeState<TDocument, TSelection>,
  storage: EditorStorageAdapter<TDocument>,
  options?: LoadEditorRuntimePersistenceOptions<TDocument, TSelection>,
): Promise<LoadEditorRuntimePersistenceResult<TDocument, TSelection>>;
declare function loadEditorRuntimeConflictPersistence<TDocument, TSelection = unknown>(
  runtime: EditorRuntimeState<TDocument, TSelection>,
  storage: EditorConflictStorageAdapter<TDocument>,
  options?: LoadEditorRuntimeConflictPersistenceOptions<TDocument, TSelection>,
): Promise<LoadEditorRuntimeConflictPersistenceResult<TDocument, TSelection>>;

declare function saveEditorRuntimePersistence<TDocument, TSelection = unknown>(
  runtime: EditorRuntimeState<TDocument, TSelection>,
  storage: EditorStorageAdapter<TDocument>,
  options?: SaveEditorRuntimePersistenceOptions,
): Promise<SaveEditorRuntimePersistenceResult<TDocument, TSelection>>;
declare function saveEditorRuntimeConflictPersistence<TDocument, TSelection = unknown>(
  runtime: EditorRuntimeState<TDocument, TSelection>,
  storage: EditorConflictStorageAdapter<TDocument>,
  options?: SaveEditorRuntimeConflictPersistenceOptions,
): Promise<SaveEditorRuntimeConflictPersistenceResult<TDocument, TSelection>>;

declare function createEditorRuntimePersistenceController<TDocument, TSelection = unknown>(
  options: EditorRuntimePersistenceControllerOptions<TDocument, TSelection>,
): EditorRuntimePersistenceController<TDocument, TSelection>;
declare function createEditorRuntimeConflictPersistenceController<TDocument, TSelection = unknown>(
  options: EditorRuntimeConflictPersistenceControllerOptions<TDocument, TSelection>,
): EditorRuntimePersistenceController<TDocument, TSelection>;

export {
  EditorConflictStorageAdapter,
  EditorPersistenceState,
  EditorRuntimeConflictPersistenceControllerOptions,
  EditorRuntimePersistenceController,
  EditorRuntimePersistenceControllerOptions,
  LoadEditorRuntimeConflictPersistenceOptions,
  LoadEditorRuntimeConflictPersistenceResult,
  LoadEditorRuntimePersistenceOptions,
  LoadEditorRuntimePersistenceResult,
  SaveEditorRuntimeConflictPersistenceOptions,
  SaveEditorRuntimeConflictPersistenceResult,
  SaveEditorRuntimePersistenceOptions,
  SaveEditorRuntimePersistenceResult,
  clearEditorPersistenceConflict,
  createEditorPersistenceState,
  createEditorRuntimeConflictPersistenceController,
  createEditorRuntimePersistenceController,
  loadEditorRuntimeConflictPersistence,
  loadEditorRuntimePersistence,
  saveEditorRuntimeConflictPersistence,
  saveEditorRuntimePersistence,
};
```

## plugins.d.ts

```ts
import { EditorAspectDefinition } from "./aspects.js";
import {
  EditorContextualCommandDefinition,
  EditorCommandDiagnostic,
  EditorCommandContext,
  EditorResolvedCommandDefinition,
} from "./commands.js";
import {
  e as EditorOperationPreflightContext,
  f as EditorOperationPreflightIssue,
} from "./types-[hash].js";
import { g as EditorRuntimeValidator, E as EditorRuntimeOptions } from "./types-[hash].js";
import "./history.js";
import "./hotkeys.js";
import "./telemetry.js";
import "./serialization.js";

type EditorPlugin<TDocument = unknown, TSelection = unknown> = {
  id: string;
  label?: string;
  commands?: readonly EditorContextualCommandDefinition<string, TDocument, TSelection>[];
  validators?: readonly EditorRuntimeValidator<TDocument>[];
  aspects?: readonly EditorAspectDefinition<TDocument, unknown>[];
  operationPreflight?: readonly ((
    context: EditorOperationPreflightContext<TDocument, TSelection>,
  ) => readonly EditorOperationPreflightIssue[])[];
  metadata?: Record<string, unknown>;
};
type EditorPluginRegistry<TDocument, TSelection> = {
  plugins: readonly EditorPlugin<TDocument, TSelection>[];
  commands: readonly EditorContextualCommandDefinition<string, TDocument, TSelection>[];
  validators: readonly EditorRuntimeValidator<TDocument>[];
  aspects: readonly EditorAspectDefinition<TDocument, unknown>[];
};
type EditorPluginDiagnostic = {
  pluginId: string;
  path: string;
  message: string;
  severity: "error" | "warning";
};
declare function createEditorPluginRegistry<TDocument, TSelection>(
  plugins: readonly EditorPlugin<TDocument, TSelection>[],
): EditorPluginRegistry<TDocument, TSelection>;
declare function getEditorPluginDiagnostics<TDocument, TSelection>(
  registry: EditorPluginRegistry<TDocument, TSelection>,
): readonly (EditorPluginDiagnostic | EditorCommandDiagnostic<string>)[];
/**
 * Composes plugin validators, aspects and operation preflight into Runtime options. When
 * `baseOptions.telemetry` is set, a throwing plugin hook is reported as `plugin.failure` and
 * the error is rethrown unchanged.
 */
declare function resolveEditorPluginRuntimeOptions<TDocument, TSelection>(
  registry: EditorPluginRegistry<TDocument, TSelection>,
  baseOptions: EditorRuntimeOptions<TDocument, TSelection>,
): EditorRuntimeOptions<TDocument, TSelection> & {
  preflight: (
    context: EditorOperationPreflightContext<TDocument, TSelection>,
  ) => readonly EditorOperationPreflightIssue[];
};
declare function resolveEditorPluginCommands<TDocument, TSelection>(
  registry: EditorPluginRegistry<TDocument, TSelection>,
  context: EditorCommandContext<TDocument, TSelection>,
): readonly EditorResolvedCommandDefinition<string>[];

export {
  type EditorPlugin,
  type EditorPluginDiagnostic,
  type EditorPluginRegistry,
  createEditorPluginRegistry,
  getEditorPluginDiagnostics,
  resolveEditorPluginCommands,
  resolveEditorPluginRuntimeOptions,
};
```

## react.d.ts

```ts
import * as React from "react";
import {
  E as EditorRuntimeOptions,
  b as EditorRuntimeState,
  d as EditorRuntimeUpdate,
  C as CommitEditorRuntimeOptions,
  R as ResetEditorRuntimeOptions,
  a as EditorRuntimeSelection,
} from "./types-[hash].js";
import { EditorStorageAdapter } from "./browser.js";
import {
  E as EditorAutosaveOptions,
  f as EditorPersistenceErrorContext,
  h as EditorPersistenceEventHandler,
  b as EditorConflictStorageAdapter,
  k as EditorPersistenceState,
} from "./controller-types-[hash].js";
export { a as EditorAutosaveRetryOptions } from "./controller-types-[hash].js";
import { a as EditorSession, j as EditorSessionState } from "./session-[hash].js";
import { EditorCommandDefinition } from "./hotkeys.js";
import { EditorTreeState, EditorTreeNodeId } from "./tree.js";
import "./aspects.js";
import "./history.js";
import "./serialization.js";
import "./telemetry.js";

type ControllableEditorStateOptions<T> = {
  value?: T;
  defaultValue: T | (() => T);
  onChange?: (value: T) => void;
};
declare function useControllableEditorState<T>({
  value,
  defaultValue,
  onChange,
}: ControllableEditorStateOptions<T>): [T, (value: T | ((previous: T) => T)) => void];
type UseEditorRuntimeOptions<TDocument, TSelection = unknown> = EditorRuntimeOptions<
  TDocument,
  TSelection
> & {
  value?: EditorRuntimeState<TDocument, TSelection>;
  onChange?: (state: EditorRuntimeState<TDocument, TSelection>) => void;
};
type UseEditorRuntimeResult<TDocument, TSelection = unknown> = {
  state: EditorRuntimeState<TDocument, TSelection>;
  setState: React.Dispatch<React.SetStateAction<EditorRuntimeState<TDocument, TSelection>>>;
  commit: (
    update: EditorRuntimeUpdate<TDocument, TSelection>,
    options?: CommitEditorRuntimeOptions<TSelection>,
  ) => void;
  undo: () => void;
  redo: () => void;
  reset: (document: TDocument, options?: ResetEditorRuntimeOptions<TSelection>) => void;
  markSaved: () => void;
  setSelection: (selection: EditorRuntimeSelection<TSelection>) => void;
};
declare function useEditorRuntime<TDocument, TSelection = unknown>(
  options: UseEditorRuntimeOptions<TDocument, TSelection>,
): UseEditorRuntimeResult<TDocument, TSelection>;

type UsePersistentEditorRuntimeOptions<TDocument, TSelection = unknown> = UseEditorRuntimeOptions<
  TDocument,
  TSelection
> & {
  storage: EditorStorageAdapter<TDocument>;
  autosave?: boolean | EditorAutosaveOptions;
  loadOnMount?: boolean;
  canSave?: (runtime: EditorRuntimeState<TDocument, TSelection>) => boolean;
  onPersistenceError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
  onPersistenceEvent?: EditorPersistenceEventHandler;
};
type UsePersistentEditorRuntimeResult<TDocument, TSelection = unknown> = UseEditorRuntimeResult<
  TDocument,
  TSelection
> & {
  persistence: EditorPersistenceState;
  load: () => Promise<void>;
  save: (options?: { force?: boolean }) => Promise<boolean>;
};
type UseConflictAwareEditorRuntimeOptions<TDocument, TSelection = unknown> = Omit<
  UsePersistentEditorRuntimeOptions<TDocument, TSelection>,
  "storage"
> & {
  storage: EditorConflictStorageAdapter<TDocument>;
};
type UseConflictAwareEditorRuntimeResult<TDocument, TSelection = unknown> = UseEditorRuntimeResult<
  TDocument,
  TSelection
> & {
  persistence: EditorPersistenceState;
  load: () => Promise<void>;
  save: (options?: { force?: boolean }) => Promise<boolean>;
};
declare function usePersistentEditorRuntime<TDocument, TSelection = unknown>(
  options: UsePersistentEditorRuntimeOptions<TDocument, TSelection>,
): UsePersistentEditorRuntimeResult<TDocument, TSelection>;
declare function useConflictAwareEditorRuntime<TDocument, TSelection = unknown>(
  options: UseConflictAwareEditorRuntimeOptions<TDocument, TSelection>,
): UseConflictAwareEditorRuntimeResult<TDocument, TSelection>;

/** Subscribes a component to an editor session created with `createEditorSession`. */
declare function useEditorSession<TDocument, TSelection = unknown>(
  session: EditorSession<TDocument, TSelection>,
): EditorSessionState<TDocument, TSelection>;

type UseEditorHotkeysOptions<TId extends string> = {
  commands: readonly EditorCommandDefinition<TId>[];
  disabled?: boolean;
  readOnly?: boolean;
  allowEditableTargets?: boolean;
  scopeRef?: React.RefObject<HTMLElement | null>;
};
declare function useEditorHotkeys<TId extends string>({
  commands,
  disabled,
  readOnly,
  allowEditableTargets,
  scopeRef,
}: UseEditorHotkeysOptions<TId>): void;

type UseEditorTreeStateResult = {
  state: EditorTreeState;
  setState: React.Dispatch<React.SetStateAction<EditorTreeState>>;
  select: (id: EditorTreeNodeId | null) => void;
  expand: (id: EditorTreeNodeId) => void;
  collapse: (id: EditorTreeNodeId) => void;
  toggle: (id: EditorTreeNodeId) => void;
};
declare function useEditorTreeState(
  initialState?: Partial<EditorTreeState>,
): UseEditorTreeStateResult;

export {
  type ControllableEditorStateOptions,
  EditorAutosaveOptions,
  type UseConflictAwareEditorRuntimeOptions,
  type UseConflictAwareEditorRuntimeResult,
  type UseEditorHotkeysOptions,
  type UseEditorRuntimeOptions,
  type UseEditorRuntimeResult,
  type UseEditorTreeStateResult,
  type UsePersistentEditorRuntimeOptions,
  type UsePersistentEditorRuntimeResult,
  useConflictAwareEditorRuntime,
  useControllableEditorState,
  useEditorHotkeys,
  useEditorRuntime,
  useEditorSession,
  useEditorTreeState,
  usePersistentEditorRuntime,
};
```

## runtime.d.ts

```ts
import {
  b as EditorRuntimeState,
  d as EditorRuntimeUpdate,
  C as CommitEditorRuntimeOptions,
  E as EditorRuntimeOptions,
  R as ResetEditorRuntimeOptions,
  a as EditorRuntimeSelection,
} from "./types-[hash].js";
export {
  c as EditorRuntimeStatus,
  e as EditorRuntimeUpdateContext,
  f as EditorRuntimeValidationIssue,
  g as EditorRuntimeValidator,
} from "./types-[hash].js";
import { EditorChangeOrigin } from "./aspects.js";
import { EditorHotkeyMap, EditorCommandDefinition } from "./hotkeys.js";
import "./history.js";
import "./serialization.js";
import "./telemetry.js";

declare function createEditorRuntime<TDocument, TSelection = unknown>(
  options: EditorRuntimeOptions<TDocument, TSelection>,
): EditorRuntimeState<TDocument, TSelection>;
declare function commitEditorRuntime<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
  update: EditorRuntimeUpdate<TDocument, TSelection>,
  options?: CommitEditorRuntimeOptions<TSelection>,
): EditorRuntimeState<TDocument, TSelection>;
declare function undoEditorRuntime<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
  options?: {
    origin?: EditorChangeOrigin;
  },
): EditorRuntimeState<TDocument, TSelection>;
declare function redoEditorRuntime<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
  options?: {
    origin?: EditorChangeOrigin;
  },
): EditorRuntimeState<TDocument, TSelection>;
declare function resetEditorRuntime<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
  document: TDocument,
  options?: ResetEditorRuntimeOptions<TSelection>,
): EditorRuntimeState<TDocument, TSelection>;
declare function markEditorRuntimeSaved<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
): EditorRuntimeState<TDocument, TSelection>;
declare function setEditorRuntimeSelection<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
  selection: EditorRuntimeSelection<TSelection>,
): EditorRuntimeState<TDocument, TSelection>;
declare function validateEditorRuntime<TDocument, TSelection = unknown>(
  state: EditorRuntimeState<TDocument, TSelection>,
): EditorRuntimeState<TDocument, TSelection>;

type EditorRuntimeCommandId = "undo" | "redo" | "reset" | "save";
type EditorDocumentIoCommandId = "save" | "import" | "export";
declare const defaultEditorRuntimeCommandHotkeys: EditorHotkeyMap<EditorRuntimeCommandId>;
declare const defaultEditorRuntimeCommandLabels: Record<EditorRuntimeCommandId, string>;
declare const defaultEditorDocumentIoCommandHotkeys: EditorHotkeyMap<EditorDocumentIoCommandId>;
declare const defaultEditorDocumentIoCommandLabels: Record<EditorDocumentIoCommandId, string>;
type EditorRuntimeCommandsOptions<TDocument, TSelection = unknown> = {
  runtime: EditorRuntimeState<TDocument, TSelection>;
  setRuntime: (
    updater: (
      runtime: EditorRuntimeState<TDocument, TSelection>,
    ) => EditorRuntimeState<TDocument, TSelection>,
  ) => void;
  getResetDocument: () => TDocument;
  onSave?: (runtime: EditorRuntimeState<TDocument, TSelection>) => void | Promise<void>;
  hotkeys?: Partial<EditorHotkeyMap<EditorRuntimeCommandId>>;
  labels?: Partial<Record<EditorRuntimeCommandId, string>>;
  include?: readonly EditorRuntimeCommandId[];
  disabled?: Partial<Record<EditorRuntimeCommandId, boolean>>;
};
type EditorDocumentIoCommandsOptions<TDocument, TSelection = unknown> = {
  runtime: EditorRuntimeState<TDocument, TSelection>;
  save?: {
    run: (runtime: EditorRuntimeState<TDocument, TSelection>) => void | Promise<void>;
    disabled?: boolean;
  };
  import?: {
    run: () => void | Promise<void>;
    disabled?: boolean;
  };
  export?: {
    run: (runtime: EditorRuntimeState<TDocument, TSelection>) => void | Promise<void>;
    disabled?: boolean;
  };
  hotkeys?: Partial<EditorHotkeyMap<EditorDocumentIoCommandId>>;
  labels?: Partial<Record<EditorDocumentIoCommandId, string>>;
  include?: readonly EditorDocumentIoCommandId[];
};
declare function createEditorRuntimeCommands<TDocument, TSelection = unknown>(
  options: EditorRuntimeCommandsOptions<TDocument, TSelection>,
): readonly EditorCommandDefinition<EditorRuntimeCommandId>[];
declare function createEditorDocumentIoCommands<TDocument, TSelection = unknown>(
  options: EditorDocumentIoCommandsOptions<TDocument, TSelection>,
): readonly EditorCommandDefinition<EditorDocumentIoCommandId>[];

export {
  CommitEditorRuntimeOptions,
  type EditorDocumentIoCommandId,
  type EditorDocumentIoCommandsOptions,
  type EditorRuntimeCommandId,
  type EditorRuntimeCommandsOptions,
  EditorRuntimeOptions,
  EditorRuntimeSelection,
  EditorRuntimeState,
  EditorRuntimeUpdate,
  ResetEditorRuntimeOptions,
  commitEditorRuntime,
  createEditorDocumentIoCommands,
  createEditorRuntime,
  createEditorRuntimeCommands,
  defaultEditorDocumentIoCommandHotkeys,
  defaultEditorDocumentIoCommandLabels,
  defaultEditorRuntimeCommandHotkeys,
  defaultEditorRuntimeCommandLabels,
  markEditorRuntimeSaved,
  redoEditorRuntime,
  resetEditorRuntime,
  setEditorRuntimeSelection,
  undoEditorRuntime,
  validateEditorRuntime,
};
```

## selection.d.ts

```ts
import { EditorEntityId } from "./entities.js";
import { EditorTreeNode, EditorTreeNodeId } from "./tree.js";

type EditorSelection =
  | {
      kind: "empty";
    }
  | {
      kind: "entity";
      ids: readonly EditorEntityId[];
      anchorId?: EditorEntityId;
    }
  | {
      kind: "range";
      anchorId: EditorEntityId;
      focusId: EditorEntityId;
    };
declare const emptyEditorSelection: EditorSelection;
declare function createEditorEntitySelection(
  ids: readonly EditorEntityId[],
  anchorId?: EditorEntityId | undefined,
): EditorSelection;
declare function getEditorSelectedEntityIds(selection: EditorSelection | null): EditorEntityId[];
declare function isEditorEntitySelected(
  selection: EditorSelection | null,
  id: EditorEntityId,
): boolean;
declare function addEditorEntityToSelection(
  selection: EditorSelection | null,
  id: EditorEntityId,
): EditorSelection;
declare function removeEditorEntityFromSelection(
  selection: EditorSelection | null,
  id: EditorEntityId,
): EditorSelection;
declare function toggleEditorEntitySelection(
  selection: EditorSelection | null,
  id: EditorEntityId,
): EditorSelection;
declare function normalizeEditorSelection(
  selection: EditorSelection | null,
  exists: (id: EditorEntityId) => boolean,
): EditorSelection;
declare function editorSelectionFromTreeNode(
  node:
    | EditorTreeNode<{
        entityId?: EditorEntityId;
      }>
    | EditorTreeNode,
): EditorSelection;
declare function getEditorSelectionPrimaryEntityId(
  selection: EditorSelection | null,
): EditorEntityId | null;
declare function getEditorSelectionTreeNodeId(
  selection: EditorSelection | null,
  mapEntityIdToTreeNodeId?: (id: EditorEntityId) => EditorTreeNodeId | null | undefined,
): EditorTreeNodeId | null;

export {
  type EditorSelection,
  addEditorEntityToSelection,
  createEditorEntitySelection,
  editorSelectionFromTreeNode,
  emptyEditorSelection,
  getEditorSelectedEntityIds,
  getEditorSelectionPrimaryEntityId,
  getEditorSelectionTreeNodeId,
  isEditorEntitySelected,
  normalizeEditorSelection,
  removeEditorEntityFromSelection,
  toggleEditorEntitySelection,
};
```

## serialization.d.ts

```ts
type EditorParseIssue = {
  path: string;
  message: string;
};
declare class EditorJsonParseError extends Error {
  issues: readonly EditorParseIssue[];
  constructor(issues: readonly EditorParseIssue[]);
}
declare class EditorMigrationError extends Error {
  constructor(message: string);
}
/**
 * Defines how a host editor document is normalized, read from unknown input, validated, and
 * identified inside a serialized envelope.
 *
 * `format` should be globally specific to the document type. `schemaVersion` is compared against
 * incoming envelopes before migrations run.
 */
type EditorDocumentAdapter<TDocument> = {
  format: string;
  schemaVersion: number | string;
  normalize: (document: TDocument) => TDocument;
  read: (input: unknown, path?: string) => TDocument;
  validate?: (document: TDocument) => readonly EditorParseIssue[];
  unwrapLegacyEnvelope?: (input: Record<string, unknown>) => unknown | undefined;
};
type SerializedEditorDocument<
  TDocument,
  TFormat extends string = string,
  TVersion extends number | string = number,
> = {
  format: TFormat;
  schemaVersion: TVersion;
  exportedAt?: string;
  metadata?: Record<string, unknown>;
  document: TDocument;
};
type SerializeEditorDocumentOptions = {
  exportedAt?: string | Date | false;
  metadata?: Record<string, unknown>;
};
type ReadEditorDocumentOptions<TDocument> = {
  migrations?: EditorDocumentMigrations<TDocument>;
  path?: string;
};
type EditorDocumentMigration<TDocument> = (
  input: SerializedEditorDocument<unknown>,
  adapter: EditorDocumentAdapter<TDocument>,
) => SerializedEditorDocument<unknown> | unknown;
type EditorDocumentMigrations<TDocument> = Record<
  string | number,
  EditorDocumentMigration<TDocument>
>;
declare function serializeEditorDocument<
  TDocument,
  TFormat extends string = string,
  TVersion extends number | string = number,
>(
  document: TDocument,
  adapter: EditorDocumentAdapter<TDocument> & {
    format: TFormat;
    schemaVersion: TVersion;
  },
  options?: SerializeEditorDocumentOptions,
): SerializedEditorDocument<TDocument, TFormat, TVersion>;
declare function parseEditorDocumentJson<TDocument>(
  text: string,
  adapter: EditorDocumentAdapter<TDocument>,
  options?: ReadEditorDocumentOptions<TDocument>,
): TDocument;
declare function readEditorDocument<TDocument>(
  input: unknown,
  adapter: EditorDocumentAdapter<TDocument>,
  options?: ReadEditorDocumentOptions<TDocument>,
): TDocument;
declare function migrateEditorDocument<TDocument>(
  input: unknown,
  adapter: EditorDocumentAdapter<TDocument>,
  migrations?: EditorDocumentMigrations<TDocument>,
  seenVersions?: ReadonlySet<string>,
): unknown;
/**
 * Options shared by the path-addressed input readers. `message` replaces the default issue message,
 * so a specialization can keep its own wording (for example `"Node id must be a non-empty string."`).
 */
type EditorInputReadOptions = {
  message?: string;
};
/**
 * `true` rejects `""`; `"trimmed"` also rejects whitespace-only strings.
 */
type EditorInputNonEmptyPolicy = boolean | "trimmed";
type EditorInputStringReadOptions = EditorInputReadOptions & {
  nonEmpty?: EditorInputNonEmptyPolicy;
};
/**
 * Appends one segment to a dotted parse-issue path. An empty root yields the bare segment, so
 * readers can start at `""` and report `nodes.0.id` rather than `.nodes.0.id`.
 */
declare function joinEditorParsePath(path: string, segment: string | number): string;
/** Throws an {@link EditorJsonParseError} carrying a single issue at `path`. */
declare function throwEditorParseIssue(path: string, message: string): never;
/** Reads a plain object (not an array or `null`) or throws a parse issue at `path`. */
declare function requireEditorRecord(
  input: unknown,
  path: string,
  options?: EditorInputReadOptions,
): Record<string, unknown>;
/** Reads an array or throws a parse issue at `path`. */
declare function requireEditorArray(
  input: unknown,
  path: string,
  options?: EditorInputReadOptions,
): unknown[];
/** Reads a string, optionally rejecting empty or whitespace-only values, or throws at `path`. */
declare function requireEditorString(
  input: unknown,
  path: string,
  options?: EditorInputStringReadOptions,
): string;
/** Reads a finite number (rejecting `NaN` and infinities) or throws a parse issue at `path`. */
declare function requireEditorFiniteNumber(
  input: unknown,
  path: string,
  options?: EditorInputReadOptions,
): number;
/** Reads a boolean or throws a parse issue at `path`. */
declare function requireEditorBoolean(
  input: unknown,
  path: string,
  options?: EditorInputReadOptions,
): boolean;
/**
 * Reads an array whose every element is a string satisfying `nonEmpty`. The issue is reported at
 * the array's own `path`; compose {@link requireEditorArray} with {@link requireEditorString} when
 * each element needs its own path.
 */
declare function requireEditorStringArray(
  input: unknown,
  path: string,
  options?: EditorInputStringReadOptions,
): string[];
/**
 * Returns `undefined` for an absent (`undefined`) value and otherwise delegates to `read`, so any
 * required reader can be used for an optional field: `readOptionalEditorInput(input.label, path,
 * requireEditorString)`.
 */
declare function readOptionalEditorInput<TValue>(
  input: unknown,
  path: string,
  read: (input: unknown, path: string) => TValue,
): TValue | undefined;

export {
  type EditorDocumentAdapter,
  type EditorDocumentMigration,
  type EditorDocumentMigrations,
  type EditorInputNonEmptyPolicy,
  type EditorInputReadOptions,
  type EditorInputStringReadOptions,
  EditorJsonParseError,
  EditorMigrationError,
  type EditorParseIssue,
  type ReadEditorDocumentOptions,
  type SerializeEditorDocumentOptions,
  type SerializedEditorDocument,
  joinEditorParsePath,
  migrateEditorDocument,
  parseEditorDocumentJson,
  readEditorDocument,
  readOptionalEditorInput,
  requireEditorArray,
  requireEditorBoolean,
  requireEditorFiniteNumber,
  requireEditorRecord,
  requireEditorString,
  requireEditorStringArray,
  serializeEditorDocument,
  throwEditorParseIssue,
};
```

## session-[hash].d.ts

```ts
import {
  k as EditorPersistenceState,
  s as EditorRuntimeStateUpdater,
  E as EditorAutosaveOptions,
  j as EditorPersistenceScheduler,
} from "./controller-types-[hash].js";
import { b as EditorRuntimeState } from "./types-[hash].js";
import { EditorTelemetry } from "./telemetry.js";

type EditorSessionErrorKind =
  | "quota"
  | "permission"
  | "migration"
  | "validation"
  | "serialization"
  | "conflict"
  | "storage";
/** Typed diagnostic for every failure an editor session reports. */
declare class EditorSessionError extends Error {
  readonly kind: EditorSessionErrorKind;
  readonly cause: unknown;
  constructor(
    kind: EditorSessionErrorKind,
    message: string,
    options?: {
      cause?: unknown;
    },
  );
}
/** Classifies any thrown value into an `EditorSessionError`, keeping the original as `cause`. */
declare function toEditorSessionError(
  error: unknown,
  fallbackKind?: EditorSessionErrorKind,
): EditorSessionError;

/**
 * Slots an editor session keeps in its store: the saved `document`, the `snapshot` of the
 * last-known-good save, the `journal` of unsaved work, and the `quarantine` holding a corrupt or
 * unmigratable payload until it is exported or discarded.
 */
type EditorSessionSlot = "document" | "snapshot" | "journal" | "quarantine";
type EditorSessionRecord = {
  value: string;
  /** Store-assigned revision token; it increases on every write to the slot. */
  revision: number;
};
/**
 * Revisioned key-value store behind an editor session.
 *
 * `write` is compare-and-swap: with `expectedRevision` `null` the slot must be empty, with a number
 * the slot's current revision must match, otherwise it throws an `EditorSessionError` of kind
 * `conflict` and leaves the slot unchanged. Omitting `expectedRevision` writes unconditionally.
 */
type EditorSessionStore = {
  read: (slot: EditorSessionSlot) => Promise<EditorSessionRecord | null>;
  write: (
    slot: EditorSessionSlot,
    value: string,
    expectedRevision?: number | null,
  ) => Promise<number>;
  remove: (slot: EditorSessionSlot) => Promise<void>;
};
declare function createMemoryEditorSessionStore(): EditorSessionStore;

/** Converts documents to and from the JSON payload an editor session stores. */
type EditorSessionCodec<TDocument> = {
  /** Converts a document to a JSON-compatible payload. Defaults to the document itself. */
  serialize?: (document: TDocument) => unknown;
  /** Upgrades an older stored payload. Throwing marks the payload unmigratable. */
  migrate?: (payload: unknown) => unknown;
  /** Validates a current payload into a document. Throwing marks the payload invalid. */
  parse: (payload: unknown) => TDocument;
};

type EditorSessionLifecycle =
  | "idle"
  | "dirty"
  | "saving"
  | "saved"
  | "failed"
  | "conflicted"
  | "recoverable";
/**
 * Work found on load that the session will not apply or discard on its own: unsaved journal work
 * to restore, or a corrupt/unmigratable payload kept in quarantine for export.
 */
type EditorSessionRecovery<TDocument> =
  | {
      kind: "unsaved";
      document: TDocument;
    }
  | {
      kind: "corrupt";
      payload: string;
      error: EditorSessionError;
    };
type EditorSessionState<TDocument, TSelection = unknown> = {
  runtime: EditorRuntimeState<TDocument, TSelection>;
  persistence: EditorPersistenceState;
  lifecycle: EditorSessionLifecycle;
  recovery: EditorSessionRecovery<TDocument> | null;
  /** Typed diagnostic for the latest load, save, journal or recovery failure. */
  error: EditorSessionError | null;
};
type EditorSessionOptions<TDocument, TSelection = unknown> = {
  /** Initial runtime; its document is the fallback when the store is empty or unreadable. */
  runtime: EditorRuntimeState<TDocument, TSelection>;
  store: EditorSessionStore;
  codec: EditorSessionCodec<TDocument>;
  autosave?: boolean | EditorAutosaveOptions;
  /** Journal every unsaved revision so it can be restored after an interruption. */
  journal?: boolean;
  scheduler?: EditorPersistenceScheduler;
  now?: () => string;
  /** Opt-in telemetry for save/autosave, migration and recovery outcomes. */
  telemetry?: EditorTelemetry;
};
type EditorSession<TDocument, TSelection = unknown> = {
  getState: () => EditorSessionState<TDocument, TSelection>;
  subscribe: (listener: () => void) => () => void;
  load: () => Promise<void>;
  /** Applies a runtime transition, schedules autosave and journals unsaved work. */
  update: (updater: EditorRuntimeStateUpdater<TDocument, TSelection>) => void;
  /** Saves now, replacing any scheduled autosave. */
  flush: () => Promise<boolean>;
  cancelAutosave: () => void;
  /** Applies unsaved journal work as a dirty edit. */
  restoreRecovery: () => void;
  /** Drops the journal and quarantine after the caller has exported what it needs. */
  discardRecovery: () => Promise<void>;
  dispose: () => void;
};
declare function createEditorSession<TDocument, TSelection = unknown>(
  options: EditorSessionOptions<TDocument, TSelection>,
): EditorSession<TDocument, TSelection>;

export {
  type EditorSessionStore as E,
  type EditorSession as a,
  type EditorSessionCodec as b,
  EditorSessionError as c,
  type EditorSessionErrorKind as d,
  type EditorSessionLifecycle as e,
  type EditorSessionOptions as f,
  type EditorSessionRecord as g,
  type EditorSessionRecovery as h,
  type EditorSessionSlot as i,
  type EditorSessionState as j,
  createEditorSession as k,
  createMemoryEditorSessionStore as l,
  toEditorSessionError as t,
};
```

## session.d.ts

```ts
import { E as EditorSessionStore } from "./session-[hash].js";
export {
  a as EditorSession,
  b as EditorSessionCodec,
  c as EditorSessionError,
  d as EditorSessionErrorKind,
  e as EditorSessionLifecycle,
  f as EditorSessionOptions,
  g as EditorSessionRecord,
  h as EditorSessionRecovery,
  i as EditorSessionSlot,
  j as EditorSessionState,
  k as createEditorSession,
  l as createMemoryEditorSessionStore,
  t as toEditorSessionError,
} from "./session-[hash].js";
import "./controller-types-[hash].js";
import "./browser.js";
import "./types-[hash].js";
import "./aspects.js";
import "./history.js";
import "./serialization.js";
import "./telemetry.js";

type LocalStorageEditorSessionStoreOptions = {
  /** Key prefix; each slot is stored under `${key}:${slot}`. */
  key: string;
  storage?: Storage;
};
declare function createLocalStorageEditorSessionStore(
  options: LocalStorageEditorSessionStoreOptions,
): EditorSessionStore;
type IndexedDbEditorSessionStoreOptions = {
  databaseName: string;
  /** Object store name, default `editor-session`. */
  storeName?: string;
  indexedDB?: IDBFactory;
};
declare function createIndexedDbEditorSessionStore(
  options: IndexedDbEditorSessionStoreOptions,
): EditorSessionStore;

export {
  EditorSessionStore,
  type IndexedDbEditorSessionStoreOptions,
  type LocalStorageEditorSessionStoreOptions,
  createIndexedDbEditorSessionStore,
  createLocalStorageEditorSessionStore,
};
```

## telemetry.d.ts

```ts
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
  emit: <TName extends EditorTelemetryEventName>(
    name: TName,
    attributes: EditorTelemetryEventMap[TName],
    options?: EditorTelemetryEmitOptions,
  ) => void;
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
declare function sampleEditorTelemetry(
  rate: number,
  random?: () => number,
): EditorTelemetryProcessor;
/** Drops events whose name is not listed. */
declare function filterEditorTelemetry(
  names: readonly EditorTelemetryEventName[],
): EditorTelemetryProcessor;
/** Merges host context, such as an app version or editor kind, into every event. */
declare function enrichEditorTelemetry(
  context: Record<string, unknown> | (() => Record<string, unknown>),
): EditorTelemetryProcessor;
/** Collects events in memory, for tests and local debugging. */
declare function createEditorTelemetryRecorder(): {
  sink: EditorTelemetrySink;
  events: EditorTelemetryEvent[];
  clear: () => void;
};
/** Emits only when the host opted in. Used by Editor Core integrations. */
declare function emitEditorTelemetry<TName extends EditorTelemetryEventName>(
  telemetry: EditorTelemetry | undefined,
  name: TName,
  attributes: EditorTelemetryEventMap[TName],
  options?: EditorTelemetryEmitOptions,
): void;
/** Counts issues by severity; issues without a severity count as errors. */
declare function countEditorTelemetryIssues(issues: readonly object[]): EditorTelemetryIssueCounts;
/** The error's name only; messages may echo document content. */
declare function getEditorTelemetryErrorName(error: unknown): string;

export {
  type EditorTelemetry,
  type EditorTelemetryEmitOptions,
  type EditorTelemetryEvent,
  type EditorTelemetryEventMap,
  type EditorTelemetryEventName,
  type EditorTelemetryIssueCounts,
  type EditorTelemetryOptions,
  type EditorTelemetryProcessor,
  type EditorTelemetrySink,
  countEditorTelemetryIssues,
  createEditorTelemetry,
  createEditorTelemetryRecorder,
  editorTelemetrySchemaVersion,
  emitEditorTelemetry,
  enrichEditorTelemetry,
  filterEditorTelemetry,
  getEditorTelemetryErrorName,
  noopEditorTelemetrySink,
  sampleEditorTelemetry,
};
```

## testing.d.ts

```ts
import {
  d as EditorOperationLogMigrations,
  b as EditorOperationLogAdapter,
} from "./types-[hash].js";
import {
  EditorDocumentMigrations,
  EditorParseIssue,
  EditorDocumentAdapter,
} from "./serialization.js";
import "./aspects.js";
import "./hotkeys.js";
import "./history.js";
import "./types-[hash].js";
import "./telemetry.js";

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
declare function checkEditorDocumentAdapter<TDocument>(
  adapter: EditorDocumentAdapter<TDocument>,
  testCase: EditorDocumentAdapterCheckCase<TDocument>,
): EditorAdapterCheckResult<TDocument>;
declare function assertEditorDocumentAdapter<TDocument>(
  adapter: EditorDocumentAdapter<TDocument>,
  cases: readonly EditorDocumentAdapterCheckCase<TDocument>[],
): void;
declare function checkEditorOperationLogAdapter<TOperation>(
  adapter: EditorOperationLogAdapter<TOperation>,
  testCase: EditorOperationLogAdapterCheckCase<TOperation>,
): EditorAdapterCheckResult<readonly TOperation[]>;
declare function assertEditorOperationLogAdapter<TOperation>(
  adapter: EditorOperationLogAdapter<TOperation>,
  cases: readonly EditorOperationLogAdapterCheckCase<TOperation>[],
): void;

export {
  type EditorAdapterCheckIssue,
  type EditorAdapterCheckResult,
  type EditorAdapterCheckSeverity,
  EditorAdapterContractError,
  type EditorDocumentAdapterCheckCase,
  type EditorOperationLogAdapterCheckCase,
  assertEditorDocumentAdapter,
  assertEditorOperationLogAdapter,
  checkEditorDocumentAdapter,
  checkEditorOperationLogAdapter,
};
```

## tree.d.ts

```ts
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
declare function projectEditorTree<TDocument, TMetadata = unknown>(
  document: TDocument,
  adapter: EditorTreeAdapter<TDocument, TMetadata>,
  options?: ProjectEditorTreeOptions,
): EditorTreeProjection<TMetadata>;
declare function selectEditorTreeNode(
  state: EditorTreeState,
  id: EditorTreeNodeId | null,
): EditorTreeState;
declare function expandEditorTreeNode(
  state: EditorTreeState,
  id: EditorTreeNodeId,
): EditorTreeState;
declare function collapseEditorTreeNode(
  state: EditorTreeState,
  id: EditorTreeNodeId,
): EditorTreeState;
declare function toggleEditorTreeNode(
  state: EditorTreeState,
  id: EditorTreeNodeId,
): EditorTreeState;
declare function getEditorTreeNodePath(
  projection: Pick<EditorTreeProjection, "parentIdsById">,
  id: EditorTreeNodeId,
): EditorTreeNodePath;
declare function expandEditorTreeAncestors(
  state: EditorTreeState,
  projection: Pick<EditorTreeProjection, "parentIdsById">,
  id: EditorTreeNodeId,
): EditorTreeState;
declare function selectAndRevealEditorTreeNode(
  state: EditorTreeState,
  projection: Pick<EditorTreeProjection, "parentIdsById">,
  id: EditorTreeNodeId,
): EditorTreeState;
declare function windowEditorTreeItems<TMetadata>(
  items: readonly EditorTreeItem<TMetadata>[],
  options: {
    start?: number;
    count: number;
  },
): EditorTreeItemWindow<TMetadata>;

export {
  type EditorTreeAdapter,
  type EditorTreeItem,
  type EditorTreeItemWindow,
  type EditorTreeNode,
  type EditorTreeNodeId,
  type EditorTreeNodePath,
  type EditorTreePath,
  type EditorTreePathSegment,
  type EditorTreeProjection,
  type EditorTreeState,
  type ProjectEditorTreeOptions,
  collapseEditorTreeNode,
  createEditorTreeState,
  expandEditorTreeAncestors,
  expandEditorTreeNode,
  getEditorTreeNodePath,
  projectEditorTree,
  selectAndRevealEditorTreeNode,
  selectEditorTreeNode,
  toggleEditorTreeNode,
  windowEditorTreeItems,
};
```

## types-[hash].d.ts

```ts
import { EditorChangeOrigin } from "./aspects.js";
import { EditorHotkeyMap } from "./hotkeys.js";
import { EditorTransactionHistory } from "./history.js";
import { b as EditorRuntimeState, E as EditorRuntimeOptions } from "./types-[hash].js";
import { EditorParseIssue } from "./serialization.js";

type EditorOperation<TDocument, TSelection = unknown> = {
  id: string;
  label?: string;
  apply: (document: TDocument) => TDocument;
  invert?: (document: TDocument) => TDocument;
  selectionBefore?: TSelection;
  selectionAfter?: TSelection;
  origin?: EditorChangeOrigin;
  mergeKey?: string;
  metadata?: Record<string, unknown>;
};
type EditorOperationPreflightContext<TDocument, TSelection = unknown> = {
  readonly document: TDocument;
  readonly operation: EditorOperation<TDocument, TSelection>;
  readonly runtime: EditorRuntimeState<TDocument, TSelection>;
};
type EditorOperationPreflightIssue = {
  path: string;
  message: string;
  severity?: "error" | "warning";
};
type EditorOperationRuntimeOptions<TDocument, TSelection = unknown> = EditorRuntimeOptions<
  TDocument,
  TSelection
> & {
  operationHistoryLimit?: number;
  preflight?: (
    context: EditorOperationPreflightContext<TDocument, TSelection>,
  ) => readonly EditorOperationPreflightIssue[];
};
declare class EditorOperationRuntimeStateIdentity {
  private readonly __editorOperationRuntimeStateIdentity;
}
/**
 * Opaque Operation Runtime state created and changed through Operation Runtime transitions.
 *
 * Do not construct, copy with object spread, or deserialize this state. Its identity owns
 * operation preflight, transaction merging, and history-limit policy.
 */
type EditorOperationRuntimeState<
  TDocument,
  TSelection = unknown,
> = EditorOperationRuntimeStateIdentity & {
  readonly runtime: EditorRuntimeState<TDocument, TSelection>;
  readonly operationHistory: EditorTransactionHistory<TDocument, TSelection>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly lastMergeKey: string | null;
  readonly issues: readonly EditorOperationPreflightIssue[];
};
type ApplyEditorOperationOptions = {
  merge?: boolean;
  recordHistory?: boolean;
};
type ReplaceEditorOperationRuntimeCoreStateOptions = {
  clearIssues?: boolean;
  clearOperationHistory?: boolean;
};
type ApplyEditorInteractionOperationOptions = {
  origin?: EditorChangeOrigin;
};
type SerializedEditorOperation<
  TPayload = unknown,
  TType extends string = string,
  TVersion extends number | string = number,
> = {
  id: string;
  type: TType;
  schemaVersion: TVersion;
  payload: TPayload;
  label?: string;
  origin?: EditorChangeOrigin;
  mergeKey?: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
};
type SerializedEditorOperationLog<
  TPayload = unknown,
  TFormat extends string = string,
  TVersion extends number | string = number,
> = {
  format: TFormat;
  schemaVersion: TVersion;
  operations: readonly SerializedEditorOperation<TPayload>[];
  exportedAt?: string;
  metadata?: Record<string, unknown>;
};
type EditorOperationLogAdapter<TOperation> = {
  format: string;
  schemaVersion: number | string;
  read: (input: unknown, path?: string) => TOperation;
  normalize?: (operation: TOperation) => TOperation;
  validate?: (operation: TOperation) => readonly EditorParseIssue[];
};
type EditorOperationLogMigration<TOperation> = (
  input: SerializedEditorOperationLog<unknown>,
  adapter: EditorOperationLogAdapter<TOperation>,
) => SerializedEditorOperationLog<unknown> | unknown;
type EditorOperationLogMigrations<TOperation> = Record<
  string | number,
  EditorOperationLogMigration<TOperation>
>;
type ReadEditorOperationLogOptions<TOperation> = {
  migrations?: EditorOperationLogMigrations<TOperation>;
  path?: string;
};
type EditorOperationRuntimeCommandId = "undo" | "redo";
type EditorOperationRuntimeCommandsOptions<TDocument, TSelection = unknown> = {
  editor: EditorOperationRuntimeState<TDocument, TSelection>;
  setEditor: (
    updater: (
      editor: EditorOperationRuntimeState<TDocument, TSelection>,
    ) => EditorOperationRuntimeState<TDocument, TSelection>,
  ) => void;
  hotkeys?: Partial<EditorHotkeyMap<EditorOperationRuntimeCommandId>>;
  labels?: Partial<Record<EditorOperationRuntimeCommandId, string>>;
  disabled?: Partial<Record<EditorOperationRuntimeCommandId, boolean>>;
};

export type {
  ApplyEditorInteractionOperationOptions as A,
  EditorOperation as E,
  ReadEditorOperationLogOptions as R,
  SerializedEditorOperation as S,
  ApplyEditorOperationOptions as a,
  EditorOperationLogAdapter as b,
  EditorOperationLogMigration as c,
  EditorOperationLogMigrations as d,
  EditorOperationPreflightContext as e,
  EditorOperationPreflightIssue as f,
  EditorOperationRuntimeCommandId as g,
  EditorOperationRuntimeCommandsOptions as h,
  EditorOperationRuntimeOptions as i,
  EditorOperationRuntimeState as j,
  ReplaceEditorOperationRuntimeCoreStateOptions as k,
  SerializedEditorOperationLog as l,
};
```

## types-[hash].d.ts

```ts
import { EditorChangeOrigin, EditorAspectSnapshot, EditorAspectDefinition } from "./aspects.js";
import { EditorSnapshotHistory, EditorSnapshotHistoryOptions } from "./history.js";
import { EditorParseIssue } from "./serialization.js";
import { EditorTelemetry } from "./telemetry.js";

type EditorRuntimeStatus = "clean" | "dirty";
type EditorRuntimeSelection<TSelection = unknown> = TSelection | null;
type EditorRuntimeUpdateContext<TDocument, TSelection = unknown> = {
  readonly document: TDocument;
  readonly selection: EditorRuntimeSelection<TSelection>;
  readonly revision: number;
};
type EditorRuntimeUpdate<TDocument, TSelection = unknown> =
  | TDocument
  | ((context: EditorRuntimeUpdateContext<TDocument, TSelection>) => TDocument);
type EditorRuntimeValidationIssue = EditorParseIssue;
type EditorRuntimeValidator<TDocument> = (
  document: TDocument,
) => readonly EditorRuntimeValidationIssue[];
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

export type {
  CommitEditorRuntimeOptions as C,
  EditorRuntimeOptions as E,
  ResetEditorRuntimeOptions as R,
  EditorRuntimeSelection as a,
  EditorRuntimeState as b,
  EditorRuntimeStatus as c,
  EditorRuntimeUpdate as d,
  EditorRuntimeUpdateContext as e,
  EditorRuntimeValidationIssue as f,
  EditorRuntimeValidator as g,
};
```

## viewport.d.ts

```ts
import { EditorBounds, EditorPoint } from "./entities.js";

type EditorViewportState = {
  x: number;
  y: number;
  zoom: number;
};
type EditorViewportClamp = {
  minZoom?: number;
  maxZoom?: number;
};
type EditorSnapTarget = {
  value: number;
  id?: string;
  kind?: string;
};
type EditorSnapResult = {
  value: number;
  snapped: boolean;
  target?: EditorSnapTarget;
};
type FitEditorBoundsOptions = EditorViewportClamp & {
  padding?: number;
  viewportSize: {
    height: number;
    width: number;
  };
};
declare function createEditorViewportState(
  state?: Partial<EditorViewportState>,
): EditorViewportState;
declare function panEditorViewport(
  viewport: EditorViewportState,
  delta: EditorPoint,
): EditorViewportState;
declare function zoomEditorViewportAtPoint(
  viewport: EditorViewportState,
  zoom: number,
  point: EditorPoint,
  clamp?: EditorViewportClamp,
): EditorViewportState;
declare function screenPointToEditorPoint(
  point: EditorPoint,
  viewport: EditorViewportState,
): EditorPoint;
declare function editorPointToScreenPoint(
  point: EditorPoint,
  viewport: EditorViewportState,
): EditorPoint;
declare function fitEditorBoundsInViewport(
  bounds: EditorBounds,
  options: FitEditorBoundsOptions,
): EditorViewportState;
declare function unionEditorBounds(bounds: readonly EditorBounds[]): EditorBounds | null;
declare function doEditorBoundsIntersect(left: EditorBounds, right: EditorBounds): boolean;
declare function snapEditorValue(
  value: number,
  targets: readonly EditorSnapTarget[],
  threshold?: number,
): EditorSnapResult;
declare function snapEditorPoint(
  point: EditorPoint,
  targets: {
    x?: readonly EditorSnapTarget[];
    y?: readonly EditorSnapTarget[];
  },
  threshold?: number,
): EditorPoint;
declare function revealEditorBounds(
  bounds: readonly EditorBounds[],
  options: FitEditorBoundsOptions,
): EditorViewportState | null;

export {
  type EditorSnapResult,
  type EditorSnapTarget,
  type EditorViewportClamp,
  type EditorViewportState,
  type FitEditorBoundsOptions,
  createEditorViewportState,
  doEditorBoundsIntersect,
  editorPointToScreenPoint,
  fitEditorBoundsInViewport,
  panEditorViewport,
  revealEditorBounds,
  screenPointToEditorPoint,
  snapEditorPoint,
  snapEditorValue,
  unionEditorBounds,
  zoomEditorViewportAtPoint,
};
```
