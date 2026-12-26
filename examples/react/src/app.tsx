import * as React from "react";
import { DocumentEditor } from "./document-editor";
import { ItemEditor } from "./item-editor";

const repositoryUrl = "https://github.com/moritzbrantner/editor-core";
const linkClass =
  "inline-flex min-h-10 items-center rounded font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900";

const builtOnEditorCore = [
  { label: "Workflow editor", url: "https://moritzbrantner.github.io/workflow-editor/" },
  { label: "Graph editor", url: "https://moritzbrantner.github.io/graph-editor/" },
  { label: "Layer editor", url: "https://moritzbrantner.github.io/layer-editor/" },
  { label: "Timeline editor", url: "https://moritzbrantner.github.io/timeline-editor/" },
];

const tabs = [
  { id: "document", label: "Document editor", Panel: DocumentEditor },
  { id: "items", label: "Item editor", Panel: ItemEditor },
] as const;

export function App() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const onTabKeyDown = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = (activeIndex + step + tabs.length) % tabs.length;
      setActiveIndex(next);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <div className="mx-auto max-w-[1180px] p-4 sm:p-6">
      <header className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6">
          <h1 className="m-0 text-2xl font-extrabold text-slate-900">
            Editor Core{" "}
            <span className="block text-sm font-semibold text-slate-600 sm:ml-1 sm:inline">
              @moenarch/editor-core
            </span>
          </h1>
          <nav aria-label="Project" className="flex gap-x-5 text-sm">
            <a className={linkClass} href={repositoryUrl}>
              Source on GitHub
            </a>
            <a className={linkClass} href={`${repositoryUrl}#readme`}>
              Documentation
            </a>
          </nav>
        </div>
        <p className="mt-1 mb-3 max-w-[75ch] text-slate-700">
          The part of an editor that runs commands, keeps the undo history, saves and handles
          keyboard shortcuts.
          {activeIndex === 0 ? " Try it: change the title below, then press Undo." : null}
        </p>
        <div aria-label="Examples" className="flex flex-wrap gap-2" role="tablist">
          {tabs.map((tab, index) => (
            <button
              aria-controls={`${tab.id}-panel`}
              aria-selected={index === activeIndex}
              className="min-h-10 cursor-pointer rounded-md border border-[#d8d1c6] bg-white px-3 text-sm font-bold text-slate-700 aria-selected:border-blue-600 aria-selected:bg-blue-50 aria-selected:text-blue-800"
              id={`${tab.id}-tab`}
              key={tab.id}
              onClick={() => setActiveIndex(index)}
              onKeyDown={onTabKeyDown}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              role="tab"
              tabIndex={index === activeIndex ? 0 : -1}
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main>
        {/* Both stay mounted, so switching tabs keeps unsaved work. */}
        {tabs.map(({ id, Panel }, index) => (
          <div
            aria-labelledby={`${id}-tab`}
            hidden={index !== activeIndex}
            id={`${id}-panel`}
            key={id}
            role="tabpanel"
          >
            <Panel active={index === activeIndex} />
          </div>
        ))}
      </main>

      <footer className="mt-6 flex flex-wrap items-center gap-x-5 text-sm text-slate-700">
        <span>Built on Editor Core:</span>
        {builtOnEditorCore.map(({ label, url }) => (
          <a className={linkClass} href={url} key={url}>
            {label}
          </a>
        ))}
      </footer>
    </div>
  );
}
