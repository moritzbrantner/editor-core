type EditorHotkeyEvent = Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey" | "target">;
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
declare function getEditorHotkeyFromKeyboardEvent(event: EditorHotkeyEvent): string;
declare function formatEditorShortcutLabel(shortcut: string): string;
declare function resolveEditorHotkeys<TId extends string>(defaults: EditorHotkeyMap<TId>, overrides?: Partial<EditorHotkeyMap<TId>>): EditorHotkeyMap<TId>;
declare function getEditorHotkeyConflicts<TId extends string>(id: TId, hotkey: string, hotkeys: EditorHotkeyMap<TId>, definitions?: readonly EditorCommandDefinition<TId>[]): TId[];
declare function isEditorHotkeyValid(hotkey: string): boolean;
declare function parseEditorHotkey(hotkey: string): EditorParsedHotkey | null;

export { type EditorCommandDefinition, type EditorHotkeyEvent, type EditorHotkeyMap, type EditorParsedHotkey, formatEditorShortcutLabel, getEditorHotkeyConflicts, getEditorHotkeyFromKeyboardEvent, isEditorEditableTarget, isEditorHotkeyValid, matchesEditorHotkey, parseEditorHotkey, resolveEditorHotkeys };
