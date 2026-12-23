import {
  collapseEditorTreeNode,
  createEditorTreeState,
  expandEditorTreeNode,
  selectEditorTreeNode,
  toggleEditorTreeNode
} from "./chunk-G2JUACUX.js";
import {
  createEditorPersistenceState,
  createEditorRuntimeConflictPersistenceController,
  createEditorRuntimePersistenceController
} from "./chunk-AJ2R25AF.js";
import {
  commitEditorRuntime,
  createEditorRuntime,
  markEditorRuntimeSaved,
  redoEditorRuntime,
  resetEditorRuntime,
  setEditorRuntimeSelection,
  undoEditorRuntime
} from "./chunk-FXCMGUQB.js";
import "./chunk-AP3M3U3K.js";
import {
  createEditorCommandRuntime
} from "./chunk-ZY4DYO6Z.js";
import "./chunk-YM33N5R2.js";
import "./chunk-JKPQFWDB.js";
import "./chunk-UY47UHEH.js";

// src/react/runtime-hooks.tsx
import * as React from "react";
function useControllableEditorState({
  value,
  defaultValue,
  onChange
}) {
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const [, resync] = React.useReducer((count) => count + 1, 0);
  const controlled = value !== void 0;
  const currentValue = controlled ? value : internalValue;
  const currentValueRef = React.useRef(currentValue);
  const onChangeRef = React.useRef(onChange);
  currentValueRef.current = currentValue;
  onChangeRef.current = onChange;
  const setValue = React.useCallback(
    (nextValue) => {
      const previousValue = currentValueRef.current;
      const resolved = typeof nextValue === "function" ? nextValue(previousValue) : nextValue;
      currentValueRef.current = resolved;
      if (controlled) {
        resync();
      } else {
        setInternalValue(resolved);
      }
      onChangeRef.current?.(resolved);
    },
    [controlled]
  );
  return [currentValue, setValue];
}
function useEditorRuntime(options) {
  const [state, setState] = useControllableEditorState({
    defaultValue: () => createEditorRuntime(options),
    onChange: options.onChange,
    value: options.value
  });
  const commit = React.useCallback(
    (update, commitOptions) => {
      setState((previous) => commitEditorRuntime(previous, update, commitOptions));
    },
    [setState]
  );
  const undo = React.useCallback(() => {
    setState(undoEditorRuntime);
  }, [setState]);
  const redo = React.useCallback(() => {
    setState(redoEditorRuntime);
  }, [setState]);
  const reset = React.useCallback(
    (document2, resetOptions) => {
      setState((previous) => resetEditorRuntime(previous, document2, resetOptions));
    },
    [setState]
  );
  const markSaved = React.useCallback(() => {
    setState(markEditorRuntimeSaved);
  }, [setState]);
  const setSelection = React.useCallback(
    (selection) => {
      setState((previous) => setEditorRuntimeSelection(previous, selection));
    },
    [setState]
  );
  return {
    commit,
    markSaved,
    redo,
    reset,
    setSelection,
    setState,
    state,
    undo
  };
}

// src/react/persistence-runtime-core.tsx
import * as React2 from "react";
function usePersistentEditorRuntimeCore(options, controllerKind) {
  const runtime = useEditorRuntime(options);
  const setRuntimeState = runtime.setState;
  const [persistence, setPersistence] = React2.useState(createEditorPersistenceState);
  const runtimeRef = React2.useRef(runtime.state);
  const persistenceRef = React2.useRef(persistence);
  const storageRef = React2.useRef(options.storage);
  const canSaveRef = React2.useRef(options.canSave);
  const onPersistenceErrorRef = React2.useRef(options.onPersistenceError);
  const onPersistenceEventRef = React2.useRef(options.onPersistenceEvent);
  const autosaveRef = React2.useRef(options.autosave);
  const controllerRef = React2.useRef(null);
  runtimeRef.current = runtime.state;
  persistenceRef.current = persistence;
  storageRef.current = options.storage;
  canSaveRef.current = options.canSave;
  onPersistenceErrorRef.current = options.onPersistenceError;
  onPersistenceEventRef.current = options.onPersistenceEvent;
  autosaveRef.current = options.autosave;
  const ensureController = () => controllerRef.current ??= createPersistentRuntimeController(
    controllerKind,
    runtimeRef,
    persistenceRef,
    storageRef,
    canSaveRef,
    onPersistenceErrorRef,
    onPersistenceEventRef,
    autosaveRef,
    setRuntimeState,
    setPersistence
  );
  ensureController().updateOptions({
    autosave: options.autosave,
    canSave: options.canSave,
    onError: options.onPersistenceError,
    onEvent: options.onPersistenceEvent,
    storage: options.storage
  });
  React2.useEffect(() => {
    ensureController();
    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);
  const load = React2.useCallback(async () => {
    await controllerRef.current?.load();
  }, []);
  const save = React2.useCallback(async (saveOptions = {}) => {
    return await controllerRef.current?.save(saveOptions) ?? false;
  }, []);
  const loadOnMount = options.loadOnMount ?? true;
  React2.useEffect(() => {
    if (!loadOnMount) {
      return;
    }
    void load();
  }, [load, loadOnMount]);
  React2.useEffect(() => {
    controllerRef.current?.notifyRuntimeChanged();
  }, [options.autosave, persistence.status, runtime.state.revision, runtime.state.status]);
  return {
    ...runtime,
    load,
    persistence,
    save
  };
}
function createPersistentRuntimeController(controllerKind, runtimeRef, persistenceRef, storageRef, canSaveRef, onPersistenceErrorRef, onPersistenceEventRef, autosaveRef, setRuntimeState, setPersistence) {
  const commonOptions = {
    autosave: autosaveRef.current,
    canSave: (runtime) => canSaveRef.current?.(runtime) ?? true,
    getPersistence: () => persistenceRef.current,
    getRuntime: () => runtimeRef.current,
    onError: (error, context) => onPersistenceErrorRef.current?.(error, context),
    onEvent: (event) => onPersistenceEventRef.current?.(event),
    setPersistence,
    setRuntime: setRuntimeState
  };
  if (controllerKind === "conflict") {
    return createEditorRuntimeConflictPersistenceController({
      ...commonOptions,
      storage: storageRef.current
    });
  }
  return createEditorRuntimePersistenceController({
    ...commonOptions,
    storage: storageRef.current
  });
}

// src/react/persistence-hooks.tsx
function usePersistentEditorRuntime(options) {
  return usePersistentEditorRuntimeCore(
    options,
    "storage"
  );
}
function useConflictAwareEditorRuntime(options) {
  return usePersistentEditorRuntimeCore(options, "conflict");
}

// src/react/session-hooks.tsx
import { useSyncExternalStore } from "react";
function useEditorSession(session) {
  return useSyncExternalStore(session.subscribe, session.getState, session.getState);
}

// src/react/hotkeys-hooks.tsx
import * as React3 from "react";
function useEditorHotkeys({
  commands,
  disabled = false,
  readOnly = false,
  allowEditableTargets = false,
  scopeRef
}) {
  React3.useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    const scope = scopeRef?.current ?? null;
    const runtime = createEditorCommandRuntime({
      allowEditableTargets,
      commands,
      disabled,
      readOnly,
      ...scope ? {
        isInScope: (event) => isEditorHotkeyInScope(scope, event)
      } : {}
    });
    const onKeyDown = (event) => {
      void runtime.run(event);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [allowEditableTargets, commands, disabled, readOnly, scopeRef]);
}
function isEditorHotkeyInScope(scope, event) {
  const target = event.target;
  if (target instanceof Node && scope.contains(target)) {
    return true;
  }
  const activeElement = document.activeElement;
  return activeElement === document.body || Boolean(activeElement && scope.contains(activeElement));
}

// src/react/tree-hooks.tsx
import * as React4 from "react";
function useEditorTreeState(initialState = {}) {
  const [state, setState] = React4.useState(
    () => createEditorTreeState(initialState)
  );
  const select = React4.useCallback((id) => {
    setState((previous) => selectEditorTreeNode(previous, id));
  }, []);
  const expand = React4.useCallback((id) => {
    setState((previous) => expandEditorTreeNode(previous, id));
  }, []);
  const collapse = React4.useCallback((id) => {
    setState((previous) => collapseEditorTreeNode(previous, id));
  }, []);
  const toggle = React4.useCallback((id) => {
    setState((previous) => toggleEditorTreeNode(previous, id));
  }, []);
  return {
    collapse,
    expand,
    select,
    setState,
    state,
    toggle
  };
}
export {
  useConflictAwareEditorRuntime,
  useControllableEditorState,
  useEditorHotkeys,
  useEditorRuntime,
  useEditorSession,
  useEditorTreeState,
  usePersistentEditorRuntime
};
