# @moenarch/editor-core

Headless, domain-neutral editing mechanics for editor packages.

`editor-core` owns the machinery that remains useful when the edited document changes completely: runtime state, undo/redo, semantic operations, commands, persistence, generic entity/tree helpers, generic 2D viewport math, serialization, and optional React bindings.

It intentionally does **not** define graph, workflow, timeline, media, or collaboration semantics. Those belong to the specialization that owns them.

## Install

The package is not published to npm for now (earlier versions stay on npm). Install it from git,
as described below.

### Installing from git

Every push to `main` publishes the built package as a commit on the
[`dist/editor-core`](https://github.com/moritzbrantner/editor-core/tree/dist/editor-core) branch.
A distribution commit holds exactly the packed package (`package.json`, `dist`, `README.md`,
`LICENSE`), so it installs without a build step, needs no `trustedDependencies`, and also works as
a transitive dependency. Pin one of its commits:

```json
{
  "dependencies": {
    "@moenarch/editor-core": "github:moritzbrantner/editor-core#<dist-commit-sha>"
  }
}
```

Take the SHA from the tip of `dist/editor-core` (or from the `git-dist.json` summary of the
`Package distribution` workflow run for the source commit you want); the commit message names its
source commit. Bump the SHA to upgrade. The branch only fast-forwards, so pinned commits stay
reachable.

Disable Renovate digest updates for dist-pinned packages: Renovate updates a `github:` digest to
the tip of the repository's default branch (`main`, i.e. source, not a distribution commit):

```json
{
  "packageRules": [
    {
      "matchPackageNames": ["@moenarch/editor-core"],
      "matchUpdateTypes": ["digest"],
      "enabled": false
    }
  ]
}
```

Source commits from `main` remain installable only as trusted dependencies whose `prepare` script
builds `dist` (`"trustedDependencies": ["@moenarch/editor-core"]`); prefer distribution commits.

The root entrypoint is framework-free. React helpers are available from `@moenarch/editor-core/react`.

## Intended dependency shape

```text
                 editor-core
               generic mechanics
                /            \
               /              \
       graph-editor       timeline-editor
            |
     workflow-editor
```

A product should normally consume the specialization it needs rather than reaching through it into `editor-core`.

## What belongs here

Good `editor-core` responsibilities:

- arbitrary caller-owned document and selection state
- revision and dirty-state tracking
- snapshot or transaction history
- semantic operation application and merged interaction transactions
- undo/redo and command plumbing
- generic validation/preflight hooks
- persistence/autosave lifecycle and revision tokens
- generic entity identity/hierarchy helpers
- generic tree projections
- generic 2D pan/zoom, bounds, and scalar/point snapping
- stable JSON, patches, serialization helpers, and adapter tests
- optional React bindings around the same headless mechanics

Responsibilities that do **not** belong here:

- nodes, edges, ports, or graph connection rules
- workflows, DAG semantics, or execution
- tracks, clips, time ranges, trimming, or playback
- media processing
- presence, collaborative editing protocols, or remote-operation transport

A useful test for a proposed core API is: **would it still make sense for an editor whose document is `{ text: string }` and whose selection is `{ start: number; end: number }`?** If not, it probably belongs to a specialization.

## Main entrypoints

| Import path             | Purpose                                                         |
| ----------------------- | --------------------------------------------------------------- |
| `@moenarch/editor-core` | Headless generic kernel exports                                 |
| `/runtime`              | Document runtime, selection, validation, revisions, dirty state |
| `/operations`           | Semantic operations, merged transactions, undo/redo             |
| `/history`              | Snapshot and transaction history helpers                        |
| `/commands`             | Command definitions, runtime policy, diagnostics                |
| `/persistence`          | Load/save, autosave, conflicts, revision tokens                 |
| `/session`              | Autosave session, recovery, typed storage diagnostics           |
| `/telemetry`            | Opt-in, provider-neutral telemetry sink and processors          |
| `/entities`             | Generic entity IDs, hierarchy, bounds, ID helpers               |
| `/indexes`              | Generic entity hierarchy and validation indexes                 |
| `/selection`            | Generic entity/range selection helpers                          |
| `/tree`                 | Adapter-driven tree projection and UI state                     |
| `/viewport`             | Generic 2D viewport/bounds/snap math                            |
| `/serialization`        | Versioned document envelopes and migrations                     |
| `/patches`              | Immutable JSON diff/apply/invert helpers                        |
| `/json`                 | Stable JSON helpers                                             |
| `/hotkeys`              | Shortcut matching, conflicts, labels per platform               |
| `/interaction`          | Transient interaction-session helpers                           |
| `/browser`              | Browser file/clipboard/storage helpers                          |
| `/plugins`              | Composition of generic commands/validators/aspects              |
| `/aspects`              | Derived document values                                         |
| `/testing`              | Adapter contract checks                                         |
| `/react`                | Optional React hooks                                            |

## Runtime

The generic runtime does not know the shape of either the document or the selection:

```ts
import { commitEditorRuntime, createEditorRuntime } from "@moenarch/editor-core/runtime";

type Document = { title: string };
type Selection = { start: number; end: number };

let runtime = createEditorRuntime<Document, Selection>({
  initialDocument: { title: "Draft" },
  initialSelection: { start: 0, end: 0 },
  validate(document) {
    return document.title.trim() ? [] : [{ path: "title", message: "Title is required." }];
  },
});

runtime = commitEditorRuntime(runtime, { title: "Published" });
```

Runtime state is opaque. Persist documents, not runtime objects.

## Snapshot history

`@moenarch/editor-core/history` keeps whole-document `past` / `present` / `future` stacks as plain, JSON-safe data. Three opt-in options cover what interactive editors need around them; histories that do not use them keep their original shape:

```ts
import {
  commitEditorSnapshotHistory,
  createEditorSnapshotHistory,
  undoEditorSnapshotHistory,
} from "@moenarch/editor-core/history";
import { createStableEditorJsonEquals } from "@moenarch/editor-core/json";

type Board = { items: string[]; viewport: { x: number; y: number; zoom: number } };
type Selection = { ids: string[] };

const options = {
  equals: createStableEditorJsonEquals<Board>(),
  // The viewport is view state: never an undo step, and undo/redo keep the current one.
  withView: (document: Board, viewSource: Board) => ({
    ...document,
    viewport: viewSource.viewport,
  }),
};

let history = createEditorSnapshotHistory<Board, Selection>(initialBoard, options);

// Per-entry selection: undo restores `selectionBefore`, redo `selectionAfter` (as `history.selection`).
history = commitEditorSnapshotHistory(history, withNewItem, {
  ...options,
  selectionBefore: { ids: [] },
  selectionAfter: { ids: ["new"] },
});

// Gesture coalescing: transient frames update `present` without an entry; the next normal
// commit records one entry from `history.gestureStart`, or none if the gesture ends where it began.
history = commitEditorSnapshotHistory(history, dragFrame, { ...options, transient: true });
history = commitEditorSnapshotHistory(history, dropped, options);
// Cancelling a gesture: commit `history.gestureStart ?? history.present`.

history = undoEditorSnapshotHistory(history, options);
```

- Selections are opaque `TSelection` values stored as given; editors prune ids to the document they show. A selection change alone never adds an entry. `recordEditorSnapshotHistorySelectionAfter` replaces the latest entry's `after` selection for editors that learn it only after committing.
- `withView(document, viewSource)` returns `document` carrying `viewSource`'s view state. Pass the same options to `undoEditorSnapshotHistory` / `redoEditorSnapshotHistory`; the runtime and `createEditorSnapshotHistoryCommands` forward their `history` / `historyOptions` automatically.
- Undo or redo during a gesture drops its transient frames first.

## Semantic operations

Use the operation runtime when edits need labels, selection restoration, preflight checks, or repeated pointer/key interactions merged into one undo step:

```ts
import {
  applyEditorInteractionOperation,
  createEditorOperationRuntime,
  undoEditorOperationRuntime,
} from "@moenarch/editor-core/operations";

let editor = createEditorOperationRuntime({
  initialDocument: { items: { a: { x: 0 } } },
});

editor = applyEditorInteractionOperation(editor, {
  id: "move-a",
  mergeKey: "move:a",
  apply: (document) => ({ items: { a: { x: 20 } } }),
});

editor = undoEditorOperationRuntime(editor);
```

The caller defines what an operation means. Graph connection validation, timeline trimming rules, workflow cardinality, and similar semantics remain outside core and plug into generic `preflight`/`validate` hooks.

## Keyboard shortcuts

Configure, store and match shortcuts in the `Mod+…` form, where `Mod` is Command or Control. Show them with the label functions, which use the reader's own platform:

```ts
import {
  formatEditorShortcutLabel,
  formatEditorShortcutSpokenLabel,
} from "@moenarch/editor-core/hotkeys";

formatEditorShortcutLabel("Mod+Shift+D"); // "⇧⌘D" on a Mac, "Ctrl+Shift+D" on Windows and Linux
formatEditorShortcutSpokenLabel("Mod+Shift+D"); // "Shift Command D" or "Control Shift D"
```

Record a shortcut from a key press with `getEditorHotkeyFromKeyboardEvent`. What it returns matches that same key press in `matchesEditorHotkey`; it returns `null` for a modifier key pressed on its own. The `+` key and the space bar are written `Plus` and `Space`, as in `Mod+Shift+Plus`, because `+` separates the parts.

Both label functions accept `{ platform: "apple" | "windows" | "linux" }`. A server cannot know the reader's keyboard, so pass a platform when rendering there, or render the label after hydration.

## Persistence

Persistence coordinates arbitrary documents with load/save/autosave state. Revision tokens belong to persistence and may be used for stale-save conflict detection; they do not imply collaborative editing.

```ts
import {
  createEditorRuntimePersistenceController,
  createEditorPersistenceState,
} from "@moenarch/editor-core/persistence";
```

### Editor session

`createEditorSession` bundles a Runtime, the conflict-aware persistence controller and a revisioned store into one headless session. Its `lifecycle` is `idle`, `dirty`, `saving`, `saved`, `failed`, `conflicted` or `recoverable`; failures surface as `EditorSessionError` with a `kind` of `quota`, `permission`, `migration`, `validation`, `serialization`, `conflict` or `storage`.

```ts
import {
  createEditorSession,
  createIndexedDbEditorSessionStore,
} from "@moenarch/editor-core/session";

const session = createEditorSession({
  runtime: createEditorRuntime({ initialDocument }),
  store: createIndexedDbEditorSessionStore({ databaseName: "my-editor" }),
  codec: { parse: parseDocument, migrate: migratePayload },
  autosave: { delayMs: 750 },
  journal: true,
});
await session.load();
session.update((runtime) => commitEditorRuntime(runtime, nextDocument));
```

- Stores (`createMemoryEditorSessionStore`, `createLocalStorageEditorSessionStore`, `createIndexedDbEditorSessionStore`, or your own `EditorSessionStore`) keep `document`, `snapshot`, `journal` and `quarantine` slots and reject stale writes by revision, so a second tab saving over newer work becomes `conflicted` instead of overwriting it. The browser stores only touch `localStorage`/`indexedDB` when called.
- Every successful save also writes the last-known-good `snapshot`. A failed save keeps the dirty document in memory and the snapshot in storage.
- A stored payload that fails to parse, migrate or validate is copied to `quarantine` and reported as `recovery: { kind: "corrupt", payload, error }`; the session loads the snapshot instead. Export `payload`, then call `discardRecovery()`.
- With `journal: true` each unsaved revision is written to the `journal`. After an interruption, `load()` reports `recovery: { kind: "unsaved", document }`; `restoreRecovery()` applies it as a dirty edit.
- `flush()` saves now, `cancelAutosave()` drops a scheduled autosave. React components subscribe with `useEditorSession(session)` from `/react`.

## Telemetry

Telemetry is opt-in and provider-neutral: Editor Core never sends anything and adds no analytics dependency. Create an `EditorTelemetry` with your own sink and pass it as `telemetry` to the Runtime/Operation Runtime, `createEditorCommandRuntime`, the persistence controllers, `createEditorSession`, or the base options of `resolveEditorPluginRuntimeOptions`.

```ts
import {
  createEditorTelemetry,
  enrichEditorTelemetry,
  noopEditorTelemetrySink,
  sampleEditorTelemetry,
} from "@moenarch/editor-core/telemetry";

// Explicit no-op: same as passing no telemetry at all.
const off = createEditorTelemetry({ sink: noopEditorTelemetrySink });

const telemetry = createEditorTelemetry({
  sink: (event) => console.debug(event.name, event.durationMs, event.attributes),
  processors: [
    sampleEditorTelemetry(0.1),
    enrichEditorTelemetry({ editor: "graph" }),
    (event) => (event.name === "command.run" ? null : event), // drop or redact anything
  ],
});

const runtime = createEditorOperationRuntime({ initialDocument, validate, telemetry });
```

- Every event is `{ schemaVersion: 1, name, timestamp, correlationId, durationMs?, attributes, context? }`. Names: `operation.apply`, `operation.undo`, `operation.redo`, `command.run`, `validation.summary`, `persistence.load`, `persistence.save` (with `trigger: "manual" | "autosave"`), `session.migration`, `session.recovery`, `plugin.failure`, and the host-emitted `interaction.performance`, `document.measurement` and `viewport.measurement` (`telemetry.emit(...)`).
- Attributes are ids, statuses, counts and error names. Document content, issue messages and error messages are never included.
- Sink and processor failures are swallowed (pass `onError` to see them). Command and plugin failures are reported and then rethrown unchanged.
- `createEditorTelemetryRecorder()` collects events in memory for tests.

## Generic 2D helpers

`viewport` deliberately stops at ordinary 2D coordinate and snapping mechanics. Time-to-pixel conversion belongs in a timeline package; graph routing belongs in a graph package.

```ts
import {
  createEditorViewportState,
  screenPointToEditorPoint,
  zoomEditorViewportAtPoint,
} from "@moenarch/editor-core/viewport";
```

## Domain specialization

Downstream packages should wrap core mechanics with their own vocabulary instead of pushing that vocabulary upward.

For example, `timeline-editor` may expose `TimelineEditorHistory` backed by generic transaction history, while still owning tracks, clips, ranges, snapping rules, playback, and timeline selection. `graph-editor` may use generic operation/runtime and 2D helpers while owning nodes, edges, ports, graph indexes, and connection validation.

Small adapters at these seams are intentional. A little duplication in a specialization is cheaper than creating a universal editor ontology.

## Development

```sh
bun install --frozen-lockfile
bun run verify:fast
bun run verify:release
```

Public API changes update `docs/api-report.md` with:

```sh
bun run api:update
```
