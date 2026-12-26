import * as React from "react";
import {
  formatEditorShortcutLabel,
  formatEditorShortcutSpokenLabel,
  type EditorCommandDefinition,
  type EditorHotkeyEvent,
} from "@moenarch/editor-core";

export const panelClass =
  "rounded-lg border border-[#d8d1c6] bg-[#fffdf8] shadow-[0_24px_60px_rgba(47,36,24,0.1)]";

export const buttonClass =
  "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#cfc6b8] bg-white px-3 text-sm font-semibold text-slate-800 hover:border-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-[#e3ddd2] disabled:bg-transparent disabled:text-slate-500";

/** Commands take the key press that ran them; a button click has none. */
const clickEvent: EditorHotkeyEvent = {
  altKey: false,
  ctrlKey: false,
  key: "",
  metaKey: false,
  shiftKey: false,
  target: null,
};

export function CommandButton<TId extends string>({
  command,
  disabled = command.disabled,
  onRun,
}: {
  command: EditorCommandDefinition<TId>;
  disabled?: boolean;
  onRun?: () => void;
}) {
  const hotkey = command.hotkeys?.[0];
  return (
    <button
      className={buttonClass}
      disabled={disabled}
      onClick={() => {
        onRun?.();
        void command.run?.(clickEvent);
      }}
      type="button"
    >
      {command.label}
      {hotkey ? <Shortcut className="max-lg:hidden" hotkey={hotkey} /> : null}
    </button>
  );
}

/** A shortcut in the keys of the visitor's own platform, with words for screen readers. */
export function Shortcut({ className = "", hotkey }: { className?: string; hotkey: string }) {
  return (
    <span className={className}>
      <kbd
        aria-hidden="true"
        className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-sans text-xs whitespace-nowrap text-slate-600"
      >
        {formatEditorShortcutLabel(hotkey)}
      </kbd>
      <span className="sr-only">{formatEditorShortcutSpokenLabel(hotkey)}</span>
    </span>
  );
}

export function Disclosure({
  children,
  defaultOpen = true,
  title,
}: {
  children: React.ReactNode;
  defaultOpen?: boolean;
  title: string;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <details
      className={`${panelClass} px-4`}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      open={open}
    >
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded text-sm font-bold text-slate-700 [&::-webkit-details-marker]:hidden">
        <h2 className="m-0 text-sm">{title}</h2>
        <span aria-hidden="true" className="text-slate-500">
          {open ? "−" : "+"}
        </span>
      </summary>
      <div className="pb-4 text-sm leading-6 text-slate-600">{children}</div>
    </details>
  );
}
