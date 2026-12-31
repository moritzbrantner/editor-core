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
declare function formatEditorShortcutLabel(shortcut: string, options?: EditorShortcutLabelOptions): string;
/**
 * The same shortcut in words for screen readers, which skip or misread symbols: `Shift Command D`
 * on Apple keyboards, `Control Shift D` elsewhere.
 */
declare function formatEditorShortcutSpokenLabel(shortcut: string, options?: EditorShortcutLabelOptions): string;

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
/**
 * The shortcut to store for a key press, in the `Mod+…` form. `matchesEditorHotkey` accepts it for
 * the same key press. Keys whose character the form cannot hold are stored under a name: `Plus`
 * and `Space`.
 *
 * Returns `null` for a press that is not a shortcut: a modifier key on its own.
 */
declare function getEditorHotkeyFromKeyboardEvent(event: EditorHotkeyEvent): string | null;
declare function resolveEditorHotkeys<TId extends string>(defaults: EditorHotkeyMap<TId>, overrides?: Partial<EditorHotkeyMap<TId>>): EditorHotkeyMap<TId>;
declare function getEditorHotkeyConflicts<TId extends string>(id: TId, hotkey: string, hotkeys: EditorHotkeyMap<TId>, definitions?: readonly EditorCommandDefinition<TId>[]): TId[];
declare function isEditorHotkeyValid(hotkey: string): boolean;
declare function parseEditorHotkey(hotkey: string): EditorParsedHotkey | null;

export { type EditorCommandDefinition, type EditorHotkeyEvent, type EditorHotkeyMap, type EditorParsedHotkey, type EditorShortcutLabelOptions, type EditorShortcutPlatform, formatEditorShortcutLabel, formatEditorShortcutSpokenLabel, getEditorHotkeyConflicts, getEditorHotkeyFromKeyboardEvent, getEditorShortcutPlatform, isEditorEditableTarget, isEditorHotkeyValid, matchesEditorHotkey, parseEditorHotkey, resolveEditorHotkeys };
