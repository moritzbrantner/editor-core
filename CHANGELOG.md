# Changelog

All notable changes to `@moenarch/editor-core` are documented here.

This package follows semver. While the package is in `0.x`, breaking changes may ship in minor releases, but every breaking change must be called out in this file.

## Unreleased

- Breaking: a shortcut recorded with `getEditorHotkeyFromKeyboardEvent` now always matches the key press that recorded it (#132). The `+` key is stored as `Plus` (`Mod+Shift+Plus`), the way the space bar is stored as `Space`, and labelled `+`; before, it was stored as `Mod+Shift++`, which has no key and never ran. A shortcut stored that way is not converted: record it again. The same holds for the other keys that broke: the spaces that Option+Space and AltGr+Space type are stored as `Space`, and letters whose upper case is another key or two characters (`ß`, `ı`, `ς`, `µ`) keep their own spelling in the stored form and in labels. The function returns `string | null`, with `null` for a modifier key pressed on its own (`Shift`, `Control`, `Alt`, `Meta`, `AltGraph`), which used to give `Shift+Shift`: callers drop their own filter for these keys and skip `null`. Key names are read in any letter case, so `arrowleft`, `pagedown` and `f5` in a hotkey map match.
- Breaking: `formatEditorShortcutLabel` writes the keys of the reader's own keyboard instead of the `Mod` token (#129): `Mod+Shift+D` reads `⇧⌘D` on Apple keyboards and `Ctrl+Shift+D` elsewhere, with each platform's modifier order and names for Enter, Backspace, Delete, Tab and the arrows. The label is for display only; hotkey maps, matching, conflict checks and `getEditorHotkeyFromKeyboardEvent` keep the `Mod+…` form. The optional second argument `{ platform }` fixes the platform, which server rendering needs because a server cannot know the reader's keyboard. Because of that argument, call it as `hotkeys.map((hotkey) => formatEditorShortcutLabel(hotkey))`, not `hotkeys.map(formatEditorShortcutLabel)`. New: `formatEditorShortcutSpokenLabel` gives the same shortcut in words for screen readers (`Command D`, `Control D`), and `getEditorShortcutPlatform` returns the detected platform. Release baseline updated intentionally: `./hotkeys`, and the entrypoints that share its chunk (root, `./commands`, `./runtime`, `./operations`, `./interaction`, `./persistence`, `./session`, `./plugins`, `./testing`, `./react`), grow by about 1.1 KB gzip and 1.3 KB of declarations.
- Fixed: `applyEditorPatch` inserts an `add` on an array index instead of overwriting the item there, so inverting a removal from the middle of an array restores it. Patches from `diffEditorJson` only add at the end and apply as before. Applying a patch now copies each changed container once, and `createStableEditorJsonEquals` compares documents directly, skipping subtrees they share.
- Fixed: transaction and operation undo/redo restore a recorded `null` selection instead of keeping the current one; `createEditorEntityIndexes` orders numeric `order` values by value, so fractions and negative numbers sort correctly; `unionEditorBounds` and composed plugin validators no longer overflow the call stack on very large inputs.
- Fixed lost work around saves, loads and React updates: several `useEditorRuntime` / `useControllableEditorState` updates in one event now build on each other; `usePersistentEditorRuntime` loads under StrictMode; a finished save keeps the selection made while it ran; saves are skipped (`in-flight`) while a load is pending; and a session save no longer deletes a journal that holds a newer edit or an unresolved recovery. Sessions journal once per document instead of on every selection change.
- Snapshot history gains three opt-in, JSON-safe extensions (#117), replacing the layer workflow-editor kept around it. Commit options `selectionBefore` / `selectionAfter` record a selection per entry (`pastSelections` / `futureSelections`, aligned with `past` / `future` under `limit`); undo exposes the entry's `before` and redo its `after` as `history.selection`, and `recordEditorSnapshotHistorySelectionAfter` replaces the latest `after`. The `withView(document, viewSource)` option keeps view state such as a viewport out of history: a view-only commit updates `present` without an entry, and undo/redo keep the current view. Commit option `transient` shows gesture frames without an entry and records `gestureStart`; the next normal commit adds one entry from it, or none if the gesture ends where it began; undo/redo mid-gesture drop the frames. `undoEditorSnapshotHistory` / `redoEditorSnapshotHistory` accept options, and the runtime and snapshot history commands forward theirs. History functions accept `EditorSnapshotHistoryInput` (flags optional); `EditorSnapshotHistory` gains an optional `TSelection` parameter. Unchanged commits and no-op undo/redo now return the same history object. Histories that use none of the options keep their shape. Release baseline updated intentionally: `./history` grows by about 0.8 KB gzip and 4.8 KB of declarations, and entrypoints that share the history chunk (root, `./commands`, `./runtime`, `./operations`, `./interaction`, `./persistence`, `./session`, `./plugins`, `./testing`, `./react`) by about the same.
- Added prebuilt git distribution commits: every push to `main` publishes the packed package as a fast-forward commit on `dist/editor-core` (`bun run dist:git`, `Package distribution` workflow). Its manifest has no `scripts` or `devDependencies`, so `github:moritzbrantner/editor-core#<dist-commit-sha>` installs without a build or `trustedDependencies`, including transitively. Each commit is verified by a scripts-disabled git install into a scratch consumer before it is pushed. Consumers should pin distribution commits and disable Renovate digest updates for the package.
- Added path-addressed input readers to `@moenarch/editor-core/serialization`: `joinEditorParsePath`, `throwEditorParseIssue`, `requireEditorRecord`, `requireEditorArray`, `requireEditorString`, `requireEditorFiniteNumber`, `requireEditorBoolean`, `requireEditorStringArray` and `readOptionalEditorInput`. Each throws `EditorJsonParseError` with one `{ path, message }` issue; strings accept a `nonEmpty: true | "trimmed"` policy and every reader accepts a replacement `message`. They replace the readers graph-editor, timeline-editor and layer-editor each implemented for `adapter.read` and operation-log import. Release baseline updated intentionally: `./serialization` grows by about 0.5 KB gzip, and entrypoints that share the serialization chunk (`./operations`, `./interaction`, `./testing`, root) by about 0.4 KB gzip and 3 KB of declarations.
- Added `bun run release:report` / `bun run release:baseline`: one release report (schema v1, JSON + Markdown) of added/removed/changed exports per entrypoint, export-map changes, packed files and per-entrypoint gzip/declaration sizes against `docs/release-baseline.json`. Removals, export-map changes and size-budget regressions fail; additions are reported. Replaces `size:check`.
- Added `@moenarch/editor-core/telemetry`: opt-in, provider-neutral telemetry. `createEditorTelemetry({ sink, processors })` delivers versioned event envelopes (schema version, name, timestamp, correlation ID, duration) with content-free attributes; `sampleEditorTelemetry`, `filterEditorTelemetry` and `enrichEditorTelemetry` (or any processor returning `null`) sample, drop, redact and enrich. Runtime/Operation Runtime, Command Runtime, persistence controllers, editor sessions and plugin runtime options accept `telemetry` and report validation summaries, operation/undo/redo, command, load/save/autosave, migration, recovery and plugin-failure outcomes. Sink failures never affect the editor.
- Fixed: `@moenarch/editor-core/react` bundled its own copy of React, so its hooks failed with an invalid hook call in real React apps. React is now an optional peer dependency (`^19.0.0`) and is imported, not bundled.
- Added `bun run test:consumers`: packed-tarball clean-consumer fixtures for core-only Node, a TypeScript React library, Vite + React, Next.js App Router (server/client boundary) and a Tauri frontend build, with a duplicate/incompatible editor-core/UI dependency assertion and retained logs. CI runs them in the `clean-consumers` job.
- Added `@moenarch/editor-core/session`: `createEditorSession` composes a Runtime with the conflict-aware persistence controller into one headless session with `idle`/`dirty`/`saving`/`saved`/`failed`/`conflicted`/`recoverable` lifecycle, debounced/cancellable/flushable autosave, compare-and-swap revision tokens, a last-known-good snapshot, quarantine of corrupt or unmigratable payloads, optional journaling of unsaved work, and typed `EditorSessionError` diagnostics (`quota`, `permission`, `migration`, `validation`, `serialization`, `conflict`, `storage`). Memory, localStorage and IndexedDB stores share one contract. React gains `useEditorSession`.
- Persistence controllers gain `cancelAutosave()`.

- Conformance suites can verify that registered commands cannot change a read-only document (`readOnly`), that dirty/saved state changes only through semantic document edits (`dirtyState`), and that cancelled drag/resize interactions neither change the document nor enter history (`interactions`). `EditorConformanceSuite` gains an optional trailing `TDirtyState` type parameter.
- Expanded the editor-family conformance API with normalization and migration checks, selection restoration, named serialization and persistence roundtrip cases, and invalid-import diagnostics with state-preservation checks.
- The package builds in a `prepare` script so consumers can install it as a commit-pinned git dependency (`git+https://github.com/moritzbrantner/editor-core.git#<sha>` listed in `trustedDependencies`).
- Retired npm publishing: removed the tag-triggered publish workflow and changesets. Releases are commits on `main`.
- Breaking: narrowed `editor-core` to domain-neutral editing mechanics. Graph-specific edge/port/connection/index helpers and timeline-specific range/index/selection/viewport helpers are no longer part of the core API; those semantics belong to `graph-editor` and `timeline-editor`.
- Breaking: removed the unused `@moenarch/editor-core/collaboration`, `/sync`, and `/share` entrypoints and removed remote-operation application from the generic operation runtime. Collaboration may return later behind a concrete product requirement rather than as speculative core vocabulary.
- Persistence now owns `EditorRevisionToken`; stale-save revision tokens and conflict detection remain supported without implying a collaboration protocol.
- Generic runtime, operations, history, commands, persistence, entity hierarchy, tree projection, 2D viewport/snap, JSON/patch/serialization, testing, browser, plugin, aspect, and React surfaces remain available.
- Conformance suites can now verify idempotent normalization and named migration cases without moving domain-specific normalization or versioning policy into editor-core.
- History conformance can optionally fingerprint selection state so complete undo/redo traversals prove selection restoration together with document restoration.
- Serialization and persistence conformance can register named roundtrip cases for opaque JSON-compatible custom data and other downstream-owned semantic edge cases.
- Invalid-import conformance can verify structured diagnostics while proving rejected input leaves the editor document semantically and physically unchanged.

## 0.5.0

- Breaking: `EditorRuntimeState` and `EditorOperationRuntimeState` are now nominally opaque,
  readonly values. Manual construction and object-spread copies no longer type-check; create and
  change state through the existing Runtime and Operation Runtime factories and transitions.
- Runtime-owned history stacks, operation stacks, transition contexts, and aspect snapshots are
  readonly. Generic documents, selections, origins, metadata, issues, and derived values remain
  caller-owned.
- Forged Operation Runtime state now fails before preflight or operation behavior runs instead of
  silently losing its policy.
- Existing valid factory-and-transition usage retains the same calling pattern.

## 0.4.1

- Re-published the `@moenarch/editor-core` package through the GitHub Actions trusted publishing flow.
- No runtime API changes are intended in this release.

## 0.4.0

- Moved the package to `@moenarch/editor-core`.
- Consumers should update imports from `@moritzbrantner/editor-core/*` to
  `@moenarch/editor-core/*`.
- No runtime API changes are intended in this release.
- The old `@moritzbrantner/editor-core` package will be deprecated after this package is published.

## 0.2.1

- Added `@moenarch/editor-core/sync` with headless remote operation apply helpers and
  explicit persistence conflict resolution helpers.

## 0.2.0

- Added adapter contract helpers under `@moenarch/editor-core/testing`.
- Added persistence lifecycle events for load/save observability.
- Improved React autosave behavior with latest-revision follow-up saves and optional retry.
- Added command diagnostics for duplicate ids, invalid hotkeys, conflicts, and empty labels.
- Added collaboration primitives for presence state, remote operation dedupe, and revision-token
  tracking.
- Added JSON-compatible patch diff, apply, and inversion helpers.
- Added plugin registry helpers for composing commands, validators, aspects, and operation
  preflight hooks.
- Added conflict-aware persistence helpers and a React hook for revision-token-backed storage.
- Added adoption documentation for adapters, persistence, commands, runtime selection,
  collaboration, patches, plugins, and conflict-aware persistence.
- Compatibility: `EditorPersistenceState` can now carry `revisionToken` and `conflict` when
  conflict-aware persistence is used; those fields are optional for consumers that construct state
  objects manually.

## 0.1.1

- Added multi-attempt best-of benchmark baseline checks to reduce noisy local and CI performance
  regressions.
- Updated release documentation for post-`0.1.0` npm publishes and trusted publishing from CI.
- Added Node 18 package-consumer smoke coverage for the minimum supported runtime version.

## 0.1.0

- Initial public package shape for headless editor infrastructure.
- Added tree projection, snapshot and transaction history, command and hotkey helpers, JSON serialization, browser helpers, share tokens, aspects, and React hooks.
- Added runtime document persistence helpers and an optional React autosave hook.
- Kept React helpers isolated behind the `/react` subpath so the root entrypoint stays headless.
