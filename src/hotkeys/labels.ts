import { formatEditorKey, normalizeEditorKey } from "./keys.js";

/** The keyboard a shortcut label is written for. `apple` covers macOS, iPadOS and iOS. */
export type EditorShortcutPlatform = "apple" | "windows" | "linux";

export type EditorShortcutLabelOptions = {
  /**
   * The keyboard to write for. Defaults to the reader's own, from `getEditorShortcutPlatform()`.
   * Pass it when the label is rendered on a server, which cannot know the reader's keyboard.
   */
  platform?: EditorShortcutPlatform;
};

type EditorShortcutModifier = "alt" | "ctrl" | "meta" | "mod" | "shift";

type EditorShortcutKeyName = {
  /** What the key is called on screen; `apple` where Apple menus use a symbol. */
  label: string;
  apple?: string;
  spoken: string;
};

const modifierAliases: Readonly<Record<string, EditorShortcutModifier>> = {
  alt: "alt",
  cmd: "meta",
  command: "meta",
  control: "ctrl",
  ctrl: "ctrl",
  meta: "meta",
  mod: "mod",
  option: "alt",
  shift: "shift",
};

/** Modifiers in the order each platform writes them, with the text shown and the text spoken. */
const platformModifiers: Readonly<
  Record<
    EditorShortcutPlatform,
    readonly (readonly [modifier: EditorShortcutModifier, label: string, spoken: string])[]
  >
> = {
  apple: [
    ["ctrl", "⌃", "Control"],
    ["alt", "⌥", "Option"],
    ["shift", "⇧", "Shift"],
    ["meta", "⌘", "Command"],
  ],
  windows: [
    ["meta", "Win", "Windows"],
    ["ctrl", "Ctrl", "Control"],
    ["alt", "Alt", "Alt"],
    ["shift", "Shift", "Shift"],
  ],
  linux: [
    ["meta", "Super", "Super"],
    ["ctrl", "Ctrl", "Control"],
    ["alt", "Alt", "Alt"],
    ["shift", "Shift", "Shift"],
  ],
};

/** Names shown and spoken for keys, by the name `normalizeEditorKey` gives them. */
const keyNames: ReadonlyMap<string, EditorShortcutKeyName> = new Map([
  ["ArrowDown", { label: "↓", spoken: "Down Arrow" }],
  ["ArrowLeft", { label: "←", spoken: "Left Arrow" }],
  ["ArrowRight", { label: "→", spoken: "Right Arrow" }],
  ["ArrowUp", { label: "↑", spoken: "Up Arrow" }],
  ["Backspace", { apple: "⌫", label: "Backspace", spoken: "Backspace" }],
  ["Delete", { apple: "⌦", label: "Delete", spoken: "Delete" }],
  ["Enter", { apple: "↩", label: "Enter", spoken: "Enter" }],
  ["Escape", { label: "Esc", spoken: "Escape" }],
  ["PageDown", { label: "Page Down", spoken: "Page Down" }],
  ["PageUp", { label: "Page Up", spoken: "Page Up" }],
  ["Plus", { label: "+", spoken: "Plus" }],
  ["Space", { label: "Space", spoken: "Space" }],
  ["Tab", { apple: "⇥", label: "Tab", spoken: "Tab" }],
]);

/** Characters that screen readers skip or read unclearly. */
const spokenCharacters: Readonly<Record<string, string>> = {
  "'": "Apostrophe",
  ",": "Comma",
  "-": "Minus",
  ".": "Period",
  "/": "Slash",
  ";": "Semicolon",
  "=": "Equals",
  "?": "Question Mark",
  "[": "Left Bracket",
  "\\": "Backslash",
  "]": "Right Bracket",
  "`": "Backtick",
};

/**
 * The keyboard of the reader's device. Phones without a known name, and environments without a
 * `navigator`, count as `linux`, whose labels are plain words.
 */
export function getEditorShortcutPlatform(): EditorShortcutPlatform {
  if (typeof navigator === "undefined") {
    return "linux";
  }

  const { userAgentData } = navigator as Navigator & { userAgentData?: { platform?: string } };
  const name = userAgentData?.platform || navigator.platform || navigator.userAgent || "";
  if (/mac|iphone|ipad|ipod|darwin/iu.test(name)) {
    return "apple";
  }
  return /win/iu.test(name) ? "windows" : "linux";
}

/**
 * Writes a shortcut such as `Mod+Shift+D` the way the reader's platform does: `⇧⌘D` on Apple
 * keyboards, `Ctrl+Shift+D` elsewhere. The result is for display only. Store and match the
 * `Mod+…` form.
 */
export function formatEditorShortcutLabel(
  shortcut: string,
  options: EditorShortcutLabelOptions = {},
): string {
  const platform = options.platform ?? getEditorShortcutPlatform();
  const { keys, modifiers } = readShortcut(shortcut, platform);
  const keyLabel = keys
    .map((key) => {
      const name = keyNames.get(key);
      return (
        (platform === "apple" ? name?.apple : undefined) ?? name?.label ?? formatEditorKey(key)
      );
    })
    .join("+");
  const parts = [...modifiers.map(([, label]) => label), keyLabel].filter(Boolean);
  return parts.join(platform === "apple" ? "" : "+");
}

/**
 * The same shortcut in words for screen readers, which skip or misread symbols: `Shift Command D`
 * on Apple keyboards, `Control Shift D` elsewhere.
 */
export function formatEditorShortcutSpokenLabel(
  shortcut: string,
  options: EditorShortcutLabelOptions = {},
): string {
  const platform = options.platform ?? getEditorShortcutPlatform();
  const { keys, modifiers } = readShortcut(shortcut, platform);
  return [
    ...modifiers.map(([, , spoken]) => spoken),
    ...keys.map(
      (key) => keyNames.get(key)?.spoken ?? spokenCharacters[key] ?? formatEditorKey(key),
    ),
  ].join(" ");
}

function readShortcut(shortcut: string, platform: EditorShortcutPlatform) {
  const held = new Set<EditorShortcutModifier>();
  const keys: string[] = [];

  for (const part of shortcut.split("+").map((token) => token.trim())) {
    const modifier = modifierAliases[part.toLowerCase()];
    if (modifier === "mod") {
      held.add(platform === "apple" ? "meta" : "ctrl");
    } else if (modifier) {
      held.add(modifier);
    } else if (part) {
      keys.push(normalizeEditorKey(part));
    }
  }

  return {
    keys,
    modifiers: platformModifiers[platform].filter(([modifier]) => held.has(modifier)),
  };
}
