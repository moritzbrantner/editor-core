import * as React from "react";
import { formatEditorShortcutLabel } from "@moenarch/editor-core";
import { useEditorTreeState } from "@moenarch/editor-core/react";
import { projectEditorTree } from "@moenarch/editor-core/tree";
import { buttonClass, CommandButton, Disclosure, panelClass, Shortcut } from "./controls";
import {
  accentLabels,
  accents,
  countWords,
  exampleDocumentAdapter,
  exampleDocumentTreeAdapter,
  exampleStorageKey,
  type Accent,
} from "./example-document";
import { historyLimit, useExampleEditor, type ExampleCommandId } from "./use-example-editor";

const accentStyles: Record<Accent, { band: string; focus: string; title: string }> = {
  graphite: {
    band: "bg-slate-700",
    focus: "focus:shadow-[inset_0_0_0_3px_#334155]",
    title: "text-slate-700",
  },
  cobalt: {
    band: "bg-blue-600",
    focus: "focus:shadow-[inset_0_0_0_3px_#2563eb]",
    title: "text-blue-700",
  },
  moss: {
    band: "bg-emerald-700",
    focus: "focus:shadow-[inset_0_0_0_3px_#2f7d57]",
    title: "text-emerald-800",
  },
  coral: {
    band: "bg-red-600",
    focus: "focus:shadow-[inset_0_0_0_3px_#d84a3a]",
    title: "text-red-700",
  },
};

const saveLabels = {
  saved: { mark: "✓", text: "Saved in this browser", tone: "text-emerald-800" },
  saving: { mark: "…", text: "Saving", tone: "text-slate-600" },
  unchanged: { mark: "○", text: "No changes yet", tone: "text-slate-600" },
  unsaved: { mark: "●", text: "Unsaved changes", tone: "text-amber-800" },
} as const;

const mainCommands: readonly ExampleCommandId[] = ["undo", "redo", "save"];
const moreCommands: readonly ExampleCommandId[] = ["import", "export", "reset"];

export function DocumentEditor({ active }: { active: boolean }) {
  const scopeRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef<HTMLInputElement>(null);
  const bodyRef = React.useRef<HTMLTextAreaElement>(null);
  const colourRef = React.useRef<HTMLFieldSetElement>(null);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [wideScreen] = React.useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const editor = useExampleEditor({ active, scopeRef });
  const { commands, document, state, steps } = editor;
  const tone = accentStyles[document.accent];
  const titleIssue = state.issues.find((issue) => issue.path === "title")?.message;
  const saveLabel = saveLabels[editor.saveState];
  const appliedCount = steps.filter((step) => step.applied).length;

  const tree = useEditorTreeState({ expandedIds: ["document"] });
  const { selectedId } = tree.state;
  const projection = React.useMemo(
    () => projectEditorTree(document, exampleDocumentTreeAdapter, { state: tree.state }),
    [document, tree.state],
  );

  const selectPart = (id: string) => {
    tree.select(id);
    if (id === "document.title") {
      titleRef.current?.focus();
    } else if (id === "document.body") {
      bodyRef.current?.focus();
    } else if (id === "document.accent") {
      colourRef.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus();
    }
  };

  const renderCommand = (id: ExampleCommandId) => {
    const command = commands.find((candidate) => candidate.id === id);
    return command ? (
      <CommandButton command={command} key={id} onRun={() => setMoreOpen(false)} />
    ) : null;
  };

  return (
    <div ref={scopeRef}>
      <div
        aria-label="Commands"
        className={`${panelClass} sticky top-2 z-10 mb-4 p-2`}
        role="group"
      >
        <div className="flex flex-wrap items-center gap-2">
          {mainCommands.map(renderCommand)}
          <button
            aria-controls="more-commands"
            aria-expanded={moreOpen}
            className={`${buttonClass} sm:hidden`}
            onClick={() => setMoreOpen((open) => !open)}
            type="button"
          >
            More
          </button>
          <div
            className={`${moreOpen ? "flex" : "hidden"} w-full flex-wrap gap-2 sm:flex sm:w-auto`}
            id="more-commands"
          >
            {moreCommands.map(renderCommand)}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-sm">
          <span className={`font-semibold ${saveLabel.tone}`} data-testid="save-state">
            <span aria-hidden="true">{saveLabel.mark} </span>
            {saveLabel.text}
          </span>
          <span
            className={editor.notice?.tone === "error" ? "text-red-700" : "text-slate-600"}
            role="status"
          >
            {editor.notice?.text}
          </span>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Document" className={`${panelClass} overflow-hidden`}>
          <div className={`h-2 ${tone.band}`} />
          <label
            className="block px-5 pt-4 text-sm font-semibold text-slate-600 sm:px-7"
            htmlFor="document-title"
          >
            Title
          </label>
          <input
            aria-describedby={titleIssue ? "title-issue" : undefined}
            aria-invalid={titleIssue ? true : undefined}
            aria-label="Document title"
            className={`w-full border-0 px-5 pt-1 pb-4 text-[clamp(1.9rem,4vw,3.25rem)] leading-tight font-extrabold outline-none sm:px-7 ${tone.title} ${tone.focus}`}
            id="document-title"
            onChange={(event) => editor.edit("title", event.target.value)}
            onFocus={() => tree.select("document.title")}
            placeholder="Give the document a title"
            ref={titleRef}
            value={document.title}
          />
          {titleIssue ? (
            <p className="m-0 px-5 pb-3 text-sm text-red-700 sm:px-7" id="title-issue">
              {titleIssue}
            </p>
          ) : null}
          <label
            className="block border-t border-[#d8d1c6] px-5 pt-4 text-sm font-semibold text-slate-600 sm:px-7"
            htmlFor="document-body"
          >
            Text
          </label>
          <textarea
            aria-label="Document body"
            className={`block min-h-[220px] w-full resize-y border-0 px-5 pt-1 pb-5 text-[1.08rem] leading-7 text-slate-700 outline-none sm:min-h-[260px] sm:px-7 ${tone.focus}`}
            id="document-body"
            onChange={(event) => editor.edit("body", event.target.value)}
            onFocus={() => tree.select("document.body")}
            placeholder="Type here"
            ref={bodyRef}
            value={document.body}
          />
          <fieldset
            className="m-0 border-0 border-t border-[#d8d1c6] px-5 py-4 sm:px-7"
            onFocus={() => tree.select("document.accent")}
            ref={colourRef}
          >
            <legend className="float-left mb-2 w-full text-sm font-semibold text-slate-600">
              Colour
            </legend>
            <div className="clear-both flex flex-wrap gap-2">
              {accents.map((accent) => (
                <button
                  aria-pressed={document.accent === accent}
                  className={`${buttonClass} aria-pressed:border-slate-800 aria-pressed:shadow-[inset_0_0_0_1px_#1e293b]`}
                  key={accent}
                  onClick={() => editor.setAccent(accent)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`size-4 rounded-full ${accentStyles[accent].band}`}
                  />
                  {accentLabels[accent]}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="m-0 flex flex-wrap justify-between gap-2 border-t border-[#d8d1c6] px-5 py-3 text-sm text-slate-600 sm:px-7">
            <span>{countWords(document.body)} words</span>
            <span
              className={`rounded px-1 ${selectedId === "document.updatedAt" ? "bg-amber-100" : ""}`}
            >
              Last changed {formatTime(document.updatedAt)}
            </span>
          </p>
        </section>

        <aside aria-label="Document tools" className="grid gap-4">
          <Disclosure title="History">
            <p className="m-0 mb-2">
              {steps.length === 0
                ? "Nothing to undo yet. Change the title, the text or the colour."
                : "Select a step to go back or forward to it."}
            </p>
            {steps.length > 0 ? (
              <ol aria-label="History steps" className="m-0 max-h-72 list-none overflow-y-auto p-0">
                <HistoryRow
                  current={appliedCount === 0}
                  label="Start"
                  onSelect={() => editor.goToStep(0)}
                />
                {steps.map((step, index) => (
                  <HistoryRow
                    current={appliedCount === index + 1}
                    key={index}
                    label={step.label}
                    onSelect={() => editor.goToStep(index + 1)}
                    undone={!step.applied}
                  />
                ))}
              </ol>
            ) : null}
          </Disclosure>

          <Disclosure defaultOpen={wideScreen} title="Document outline">
            <p className="m-0 mb-2">
              The document as the editor sees it, one row per part. Select a row to go to that part.
            </p>
            <ul aria-label="Document parts" className="m-0 list-none p-0">
              {projection.items.map((item) => (
                <li className="flex" key={item.node.id}>
                  {item.hasChildren ? (
                    <button
                      aria-expanded={item.expanded}
                      aria-label={`Parts of ${item.node.label}`}
                      className="size-10 shrink-0 cursor-pointer rounded-md font-bold text-slate-600 hover:bg-slate-100"
                      onClick={() => tree.toggle(item.node.id)}
                      type="button"
                    >
                      {item.expanded ? "−" : "+"}
                    </button>
                  ) : (
                    <span className="w-10 shrink-0" />
                  )}
                  <button
                    aria-current={item.selected ? "true" : undefined}
                    className="min-h-10 min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 text-left text-slate-800 hover:bg-slate-100 aria-[current]:bg-amber-100 aria-[current]:font-bold"
                    onClick={() => selectPart(item.node.id)}
                    type="button"
                  >
                    {item.node.label}
                  </button>
                </li>
              ))}
            </ul>
          </Disclosure>

          <Disclosure defaultOpen={false} title="Keyboard shortcuts">
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2">
              {commands
                .filter((command) => command.hotkeys?.length)
                .map((command) => (
                  <React.Fragment key={command.id}>
                    <dt>{command.label}</dt>
                    <dd className="m-0 flex gap-2">
                      {command.hotkeys?.map((hotkey) => (
                        <Shortcut hotkey={hotkey} key={hotkey} />
                      ))}
                    </dd>
                  </React.Fragment>
                ))}
            </dl>
            <p className="mt-3 mb-0">
              They also work while you type. On this page they replace what the browser does with
              the same keys, such as saving the web page or opening a file.
            </p>
          </Disclosure>

          <Disclosure defaultOpen={false} title="Developer details">
            <ul className="m-0 list-disc pl-5 break-words">
              <li>
                File format: {exampleDocumentAdapter.format}, version{" "}
                {exampleDocumentAdapter.schemaVersion}. Version 1 files are converted when opened.
              </li>
              <li>Draft stored in localStorage under {exampleStorageKey}.</li>
              <li>The history keeps the last {historyLimit} steps.</li>
              <li>
                A shortcut is written once, as Mod+S, and shown as{" "}
                {formatEditorShortcutLabel("Mod+S", { platform: "apple" })} on a Mac and{" "}
                {formatEditorShortcutLabel("Mod+S", { platform: "windows" })} on Windows and Linux.
              </li>
            </ul>
          </Disclosure>
        </aside>
      </div>

      <input
        accept="application/json,.json"
        aria-label="Import document JSON file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            void editor.importFile(file);
          }
        }}
        ref={editor.importInputRef}
        type="file"
      />
      <StartOverDialog
        onCancel={() => editor.setConfirmingReset(false)}
        onConfirm={editor.startOver}
        open={editor.confirmingReset}
      />
    </div>
  );
}

function HistoryRow({
  current,
  label,
  onSelect,
  undone = false,
}: {
  current: boolean;
  label: string;
  onSelect: () => void;
  undone?: boolean;
}) {
  return (
    <li>
      <button
        aria-current={current ? "step" : undefined}
        className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 text-left text-slate-800 hover:bg-slate-100 aria-[current]:bg-amber-100 aria-[current]:font-bold"
        onClick={onSelect}
        type="button"
      >
        <span className={undone ? "text-slate-600 line-through" : ""}>{label}</span>
        {current ? <span className="text-xs">now</span> : null}
        {undone ? <span className="text-xs text-slate-600">undone</span> : null}
      </button>
    </li>
  );
}

function StartOverDialog({
  onCancel,
  onConfirm,
  open,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    if (open) {
      ref.current?.showModal();
    } else {
      ref.current?.close();
    }
  }, [open]);

  return (
    <dialog
      aria-labelledby="start-over-title"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-[#d8d1c6] bg-[#fffdf8] p-5 text-slate-700 backdrop:bg-slate-900/40"
      onClose={onCancel}
      ref={ref}
    >
      <h2 className="m-0 text-lg font-bold text-slate-900" id="start-over-title">
        Start over?
      </h2>
      <p className="my-3">
        This replaces your draft with the example text and clears the history. You cannot undo it. A
        copy saved in this browser stays until you save again.
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button className={buttonClass} onClick={onCancel} type="button">
          Keep my draft
        </button>
        <button
          className="min-h-10 cursor-pointer rounded-md bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800"
          onClick={onConfirm}
          type="button"
        >
          Replace my draft
        </button>
      </div>
    </dialog>
  );
}

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "at an unknown time"
    : date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
}
