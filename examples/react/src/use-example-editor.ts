import * as React from "react";
import {
  commitEditorRuntime,
  createEditorDocumentIoCommands,
  createEditorRuntimeCommands,
  downloadEditorJson,
  ensureEditorJsonFilename,
  readEditorJsonFile,
  redoEditorRuntime,
  serializeEditorDocument,
  undoEditorRuntime,
  type EditorCommandDefinition,
  type EditorDocumentIoCommandId,
  type EditorRuntimeCommandId,
} from "@moenarch/editor-core";
import { useEditorHotkeys, usePersistentEditorRuntime } from "@moenarch/editor-core/react";
import {
  accentLabels,
  describeChange,
  equalsDocument,
  exampleDocumentAdapter,
  exampleStorage,
  parseExampleDocument,
  starterDocument,
  type Accent,
  type ExampleDocument,
  type ExampleField,
} from "./example-document";

export type ExampleCommandId = EditorRuntimeCommandId | EditorDocumentIoCommandId;

export type Notice = { text: string; tone: "error" | "info" };

export type HistoryStep = { applied: boolean; label: string };

export const historyLimit = 30;

/** Typing in one field without a longer pause than this is one undo step. */
const typingPauseMs = 1000;

const historyOptions = { equals: equalsDocument, limit: historyLimit };

// The package's default for Reset is Mod+Backspace, which deletes a word while typing, so the page
// gives Reset no shortcut. Mod+S is what people press to save.
const runtimeHotkeys = { redo: ["Mod+Shift+Z", "Mod+Y"], reset: [] };
const documentHotkeys = { save: ["Mod+S"] };

export function useExampleEditor({
  active,
  scopeRef,
}: {
  active: boolean;
  scopeRef: React.RefObject<HTMLElement | null>;
}) {
  const importInputRef = React.useRef<HTMLInputElement>(null);
  const typingRef = React.useRef<{ at: number; field: ExampleField } | null>(null);
  const [notice, setNotice] = React.useState<Notice | null>(null);
  const [confirmingReset, setConfirmingReset] = React.useState(false);

  const runtime = usePersistentEditorRuntime<ExampleDocument, string>({
    history: historyOptions,
    initialDocument: starterDocument,
    loadOnMount: true,
    onPersistenceError: (_error, { operation }) =>
      setNotice({
        text:
          operation === "load"
            ? "The draft saved in this browser could not be read. You can keep writing; saving replaces it."
            : "Not saved: this browser refused to store the draft. Download it to keep it.",
        tone: "error",
      }),
    storage: exampleStorage,
    validate: (document) => exampleDocumentAdapter.validate?.(document) ?? [],
  });
  const { persistence, reset, save, setState, state } = runtime;
  const { document, history } = state;

  const edit = React.useCallback(
    (field: ExampleField, value: string) => {
      const now = Date.now();
      const typing = typingRef.current;
      const continues =
        field !== "accent" && typing?.field === field && now - typing.at < typingPauseMs;
      typingRef.current = { at: now, field };
      setNotice(null);
      setState((current) => {
        const next = {
          ...current.document,
          [field]: value,
          updatedAt: new Date(now).toISOString(),
        };
        return commitEditorRuntime(
          // Taking back the last keystroke before committing the next keeps typing in one step.
          continues && current.canUndo ? undoEditorRuntime(current) : current,
          next,
        );
      });
    },
    [setState],
  );

  const steps = React.useMemo<readonly HistoryStep[]>(() => {
    const documents = [...history.past, history.present, ...history.future];
    return documents.slice(1).map((after, index) => ({
      applied: index < history.past.length,
      label: describeChange(documents[index], after),
    }));
  }, [history]);

  /** Undoes or redoes until exactly `count` steps are applied. */
  const goToStep = React.useCallback(
    (count: number) => {
      typingRef.current = null;
      const distance = count - steps.filter((step) => step.applied).length;
      if (distance === 0) {
        setNotice({ text: "The document is already at this step.", tone: "info" });
        return;
      }
      setState((current) => {
        let next = current;
        for (let step = 0; step < Math.abs(distance); step += 1) {
          next = distance < 0 ? undoEditorRuntime(next) : redoEditorRuntime(next);
        }
        return next;
      });
      const label = steps[distance < 0 ? count : count - 1].label.replace("Changed", "changed");
      const several = Math.abs(distance) > 1 ? `${Math.abs(distance)} changes` : label;
      setNotice({ text: `${distance < 0 ? "Undone" : "Redone"}: ${several}.`, tone: "info" });
    },
    [setState, steps],
  );

  const importFile = React.useCallback(
    async (file: File) => {
      try {
        const imported = await readEditorJsonFile(file, { parse: parseExampleDocument });
        typingRef.current = null;
        reset(imported);
        setNotice({ text: `Opened ${file.name}. Save to keep it in this browser.`, tone: "info" });
      } catch (error) {
        setNotice({
          text:
            error instanceof SyntaxError
              ? `${file.name} is not a valid JSON file. Your draft is unchanged.`
              : `${file.name} was not made by this editor. Your draft is unchanged.`,
          tone: "error",
        });
      }
    },
    [reset],
  );

  const startOver = React.useCallback(() => {
    typingRef.current = null;
    reset(starterDocument);
    setConfirmingReset(false);
    setNotice({ text: "Started over with the example text.", tone: "info" });
  }, [reset]);

  const commands = React.useMemo(() => {
    const appliedCount = steps.filter((step) => step.applied).length;
    const runtimeCommands = createEditorRuntimeCommands({
      getResetDocument: () => starterDocument,
      hotkeys: runtimeHotkeys,
      include: ["undo", "redo", "reset"],
      labels: { reset: "Start over" },
      runtime: state,
      setRuntime: setState,
    }).map((command) => ({
      ...command,
      run: () => {
        if (command.id === "undo") {
          goToStep(appliedCount - 1);
        } else if (command.id === "redo") {
          goToStep(appliedCount + 1);
        } else {
          setConfirmingReset(true);
        }
      },
    }));
    const documentCommands = createEditorDocumentIoCommands({
      export: {
        run: () => {
          const filename = document.title.trim() || "editor-document";
          downloadEditorJson(serializeEditorDocument(document, exampleDocumentAdapter), {
            filename,
          });
          setNotice({ text: `Downloaded ${ensureEditorJsonFilename(filename)}.`, tone: "info" });
        },
      },
      hotkeys: documentHotkeys,
      import: { run: () => importInputRef.current?.click() },
      labels: { export: "Download JSON" },
      runtime: state,
      save: {
        disabled: false,
        run: async () => {
          if (state.issues.length > 0) {
            setNotice({ text: "Not saved: give the document a title first.", tone: "error" });
            return;
          }
          typingRef.current = null;
          if (await save({ force: true })) {
            setNotice({ text: "Saved in this browser.", tone: "info" });
          }
        },
      },
    });
    return [...runtimeCommands, ...documentCommands] as EditorCommandDefinition<ExampleCommandId>[];
  }, [document, goToStep, save, setState, state, steps]);

  // The page answers its shortcuts even when there is nothing to do. Otherwise the browser would run
  // its own undo on the text field.
  const hotkeyCommands = React.useMemo(
    () =>
      commands.map((command) =>
        command.disabled
          ? {
              ...command,
              disabled: false,
              run: () => setNotice({ text: `Nothing to ${command.id}.`, tone: "info" }),
            }
          : command,
      ),
    [commands],
  );

  useEditorHotkeys({
    allowEditableTargets: true,
    commands: hotkeyCommands,
    disabled: !active || confirmingReset,
    scopeRef,
  });

  return {
    commands,
    confirmingReset,
    document,
    edit,
    goToStep,
    importFile,
    importInputRef,
    notice,
    saveState: getSaveState(),
    setAccent: (accent: Accent) => {
      if (accent !== document.accent) {
        edit("accent", accent);
        setNotice({ text: `Colour changed to ${accentLabels[accent]}.`, tone: "info" });
      }
    },
    setConfirmingReset,
    startOver,
    state,
    steps,
  };

  function getSaveState(): "saved" | "saving" | "unchanged" | "unsaved" {
    if (persistence.status === "saving") {
      return "saving";
    }
    if (state.status === "dirty") {
      return "unsaved";
    }
    return equalsDocument(document, starterDocument) ? "unchanged" : "saved";
  }
}
