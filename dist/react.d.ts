import * as React from 'react';
import { E as EditorRuntimeOptions, b as EditorRuntimeState, d as EditorRuntimeUpdate, C as CommitEditorRuntimeOptions, R as ResetEditorRuntimeOptions, a as EditorRuntimeSelection } from './types-B6LlmGUo.js';
import { EditorStorageAdapter } from './browser.js';
import { E as EditorAutosaveOptions, f as EditorPersistenceErrorContext, h as EditorPersistenceEventHandler, b as EditorConflictStorageAdapter, k as EditorPersistenceState } from './controller-types-lCZA_KuC.js';
export { a as EditorAutosaveRetryOptions } from './controller-types-lCZA_KuC.js';
import { a as EditorSession, j as EditorSessionState } from './session-8PKn9dHz.js';
import { EditorCommandDefinition } from './hotkeys.js';
import { EditorTreeState, EditorTreeNodeId } from './tree.js';
import './aspects.js';
import './history.js';
import './serialization.js';
import './telemetry.js';

type ControllableEditorStateOptions<T> = {
    value?: T;
    defaultValue: T | (() => T);
    onChange?: (value: T) => void;
};
declare function useControllableEditorState<T>({ value, defaultValue, onChange, }: ControllableEditorStateOptions<T>): [T, (value: T | ((previous: T) => T)) => void];
type UseEditorRuntimeOptions<TDocument, TSelection = unknown> = EditorRuntimeOptions<TDocument, TSelection> & {
    value?: EditorRuntimeState<TDocument, TSelection>;
    onChange?: (state: EditorRuntimeState<TDocument, TSelection>) => void;
};
type UseEditorRuntimeResult<TDocument, TSelection = unknown> = {
    state: EditorRuntimeState<TDocument, TSelection>;
    setState: React.Dispatch<React.SetStateAction<EditorRuntimeState<TDocument, TSelection>>>;
    commit: (update: EditorRuntimeUpdate<TDocument, TSelection>, options?: CommitEditorRuntimeOptions<TSelection>) => void;
    undo: () => void;
    redo: () => void;
    reset: (document: TDocument, options?: ResetEditorRuntimeOptions<TSelection>) => void;
    markSaved: () => void;
    setSelection: (selection: EditorRuntimeSelection<TSelection>) => void;
};
declare function useEditorRuntime<TDocument, TSelection = unknown>(options: UseEditorRuntimeOptions<TDocument, TSelection>): UseEditorRuntimeResult<TDocument, TSelection>;

type UsePersistentEditorRuntimeOptions<TDocument, TSelection = unknown> = UseEditorRuntimeOptions<TDocument, TSelection> & {
    storage: EditorStorageAdapter<TDocument>;
    autosave?: boolean | EditorAutosaveOptions;
    loadOnMount?: boolean;
    canSave?: (runtime: EditorRuntimeState<TDocument, TSelection>) => boolean;
    onPersistenceError?: (error: unknown, context: EditorPersistenceErrorContext) => void;
    onPersistenceEvent?: EditorPersistenceEventHandler;
};
type UsePersistentEditorRuntimeResult<TDocument, TSelection = unknown> = UseEditorRuntimeResult<TDocument, TSelection> & {
    persistence: EditorPersistenceState;
    load: () => Promise<void>;
    save: (options?: {
        force?: boolean;
    }) => Promise<boolean>;
};
type UseConflictAwareEditorRuntimeOptions<TDocument, TSelection = unknown> = Omit<UsePersistentEditorRuntimeOptions<TDocument, TSelection>, "storage"> & {
    storage: EditorConflictStorageAdapter<TDocument>;
};
type UseConflictAwareEditorRuntimeResult<TDocument, TSelection = unknown> = UseEditorRuntimeResult<TDocument, TSelection> & {
    persistence: EditorPersistenceState;
    load: () => Promise<void>;
    save: (options?: {
        force?: boolean;
    }) => Promise<boolean>;
};
declare function usePersistentEditorRuntime<TDocument, TSelection = unknown>(options: UsePersistentEditorRuntimeOptions<TDocument, TSelection>): UsePersistentEditorRuntimeResult<TDocument, TSelection>;
declare function useConflictAwareEditorRuntime<TDocument, TSelection = unknown>(options: UseConflictAwareEditorRuntimeOptions<TDocument, TSelection>): UseConflictAwareEditorRuntimeResult<TDocument, TSelection>;

/** Subscribes a component to an editor session created with `createEditorSession`. */
declare function useEditorSession<TDocument, TSelection = unknown>(session: EditorSession<TDocument, TSelection>): EditorSessionState<TDocument, TSelection>;

type UseEditorHotkeysOptions<TId extends string> = {
    commands: readonly EditorCommandDefinition<TId>[];
    disabled?: boolean;
    readOnly?: boolean;
    allowEditableTargets?: boolean;
    scopeRef?: React.RefObject<HTMLElement | null>;
};
declare function useEditorHotkeys<TId extends string>({ commands, disabled, readOnly, allowEditableTargets, scopeRef, }: UseEditorHotkeysOptions<TId>): void;

type UseEditorTreeStateResult = {
    state: EditorTreeState;
    setState: React.Dispatch<React.SetStateAction<EditorTreeState>>;
    select: (id: EditorTreeNodeId | null) => void;
    expand: (id: EditorTreeNodeId) => void;
    collapse: (id: EditorTreeNodeId) => void;
    toggle: (id: EditorTreeNodeId) => void;
};
declare function useEditorTreeState(initialState?: Partial<EditorTreeState>): UseEditorTreeStateResult;

export { type ControllableEditorStateOptions, EditorAutosaveOptions, type UseConflictAwareEditorRuntimeOptions, type UseConflictAwareEditorRuntimeResult, type UseEditorHotkeysOptions, type UseEditorRuntimeOptions, type UseEditorRuntimeResult, type UseEditorTreeStateResult, type UsePersistentEditorRuntimeOptions, type UsePersistentEditorRuntimeResult, useConflictAwareEditorRuntime, useControllableEditorState, useEditorHotkeys, useEditorRuntime, useEditorSession, useEditorTreeState, usePersistentEditorRuntime };
