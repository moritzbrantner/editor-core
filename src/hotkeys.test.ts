import { describe, expect, test } from "vitest";
import {
  formatEditorShortcutLabel,
  getEditorHotkeyConflicts,
  getEditorHotkeyFromKeyboardEvent,
  isEditorEditableTarget,
  isEditorHotkeyValid,
  matchesEditorHotkey,
  parseEditorHotkey,
  resolveEditorHotkeys,
} from "./hotkeys.js";

describe("hotkeys", () => {
  test("matches modifiers and normalized keys", () => {
    expect(matchesEditorHotkey(event({ key: "z", metaKey: true }), "Mod+Z")).toBe(true);
    expect(
      matchesEditorHotkey(event({ key: "Z", ctrlKey: true, shiftKey: true }), "Mod+Shift+Z"),
    ).toBe(true);
    expect(matchesEditorHotkey(event({ key: "Delete" }), "Delete")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "Backspace" }), "Backspace")).toBe(true);
    expect(matchesEditorHotkey(event({ key: " " }), "Space")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "ArrowLeft" }), "ArrowLeft")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "Home", altKey: true }), "Alt+Home")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "End", shiftKey: true }), "Shift+End")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "z", altKey: true, metaKey: true }), "Mod+Z")).toBe(
      false,
    );
  });

  test("detects editable targets", () => {
    const input = document.createElement("input");
    expect(isEditorEditableTarget(input)).toBe(true);
    expect(isEditorEditableTarget(document.createElement("textarea"))).toBe(true);
    expect(isEditorEditableTarget(document.createElement("div"))).toBe(false);
  });

  test("captures labels and detects conflicts", () => {
    expect(getEditorHotkeyFromKeyboardEvent(event({ key: "d", ctrlKey: true }))).toBe("Mod+D");
    expect(
      getEditorHotkeyFromKeyboardEvent(event({ key: "Delete", metaKey: true, shiftKey: true })),
    ).toBe("Mod+Shift+Delete");
    expect(
      getEditorHotkeyConflicts<"delete" | "duplicate" | "details">(
        "duplicate",
        "Mod+D",
        {
          delete: ["Delete"],
          duplicate: ["Mod+D"],
          details: ["ctrl+d"],
        },
        [{ id: "delete", label: "Delete" }],
      ),
    ).toEqual(["details"]);
  });

  test("resolves default hotkeys with explicit command overrides", () => {
    expect(
      resolveEditorHotkeys<"redo" | "save" | "undo">(
        {
          redo: ["Mod+Shift+Z"],
          save: ["Mod+S"],
          undo: ["Mod+Z"],
        },
        {
          redo: ["Mod+Y"],
          save: [],
        },
      ),
    ).toEqual({
      redo: ["Mod+Y"],
      save: [],
      undo: ["Mod+Z"],
    });
  });

  test("handles explicit platform modifiers and rejects malformed multi-key shortcuts", () => {
    expect(
      matchesEditorHotkey(event({ key: "k", ctrlKey: true, metaKey: true }), "Ctrl+Meta+K"),
    ).toBe(true);
    expect(matchesEditorHotkey(event({ key: "k", ctrlKey: true }), "Ctrl+Meta+K")).toBe(false);
    expect(matchesEditorHotkey(event({ key: "b" }), "A+B")).toBe(false);
    expect(parseEditorHotkey("A+B")).toBeNull();
    expect(isEditorHotkeyValid("Ctrl+K")).toBe(true);
    expect(isEditorHotkeyValid("Ctrl+K+P")).toBe(false);
    expect(
      getEditorHotkeyConflicts<"ctrl" | "meta">("ctrl", "Ctrl+K", {
        ctrl: ["Ctrl+K"],
        meta: ["Meta+K"],
      }),
    ).toEqual(["meta"]);
    expect(
      getEditorHotkeyConflicts<"invalid" | "valid">("invalid", "K+P", {
        invalid: ["K+P"],
        valid: ["Mod+K"],
      }),
    ).toEqual([]);
  });
});

describe("recorded shortcuts", () => {
  // Each row is a key press as a browser reports it, the shortcut stored for it, and its label on
  // Linux. The rule: the stored shortcut matches the key press that recorded it.
  test.each<[Partial<KeyboardEvent> & { key: string }, string, string]>([
    // Letters and digits, US layout.
    [{ key: "a" }, "A", "A"],
    [{ key: "A", shiftKey: true }, "Shift+A", "Shift+A"],
    [{ key: "A" }, "A", "A"], // Caps Lock
    [{ key: "d", ctrlKey: true }, "Mod+D", "Ctrl+D"],
    [{ key: "k", ctrlKey: true, metaKey: true }, "Mod+K", "Ctrl+K"],
    [{ key: "1" }, "1", "1"],
    [{ key: "!", shiftKey: true }, "Shift+!", "Shift+!"],
    // The + key: Shift+= on a US layout (#132), the numpad, and unshifted on a German layout.
    [{ key: "+", ctrlKey: true, shiftKey: true }, "Mod+Shift+Plus", "Ctrl+Shift++"],
    [{ key: "+" }, "Plus", "+"],
    [{ key: "+", metaKey: true }, "Mod+Plus", "Ctrl++"],
    [{ key: "=", ctrlKey: true }, "Mod+=", "Ctrl+="],
    // Punctuation, and the characters Shift turns it into.
    [{ key: "-", ctrlKey: true }, "Mod+-", "Ctrl+-"],
    [{ key: "_", shiftKey: true }, "Shift+_", "Shift+_"],
    [{ key: "," }, ",", ","],
    [{ key: "<", shiftKey: true }, "Shift+<", "Shift+<"],
    [{ key: ".", ctrlKey: true }, "Mod+.", "Ctrl+."],
    [{ key: "/" }, "/", "/"],
    [{ key: "?", shiftKey: true }, "Shift+?", "Shift+?"],
    // The space bar, which types other spaces with Option on a Mac and AltGr on a French layout.
    [{ key: " " }, "Space", "Space"],
    [{ key: " ", shiftKey: true }, "Shift+Space", "Shift+Space"],
    [{ key: "\u00a0", altKey: true }, "Alt+Space", "Alt+Space"],
    [{ key: "\u202f", altKey: true, ctrlKey: true }, "Mod+Alt+Space", "Ctrl+Alt+Space"],
    // Letters whose upper case is another key or more than one character.
    [{ key: "ß" }, "ß", "ß"],
    [{ key: "ẞ", shiftKey: true }, "Shift+ß", "Shift+ß"],
    [{ key: "ü" }, "Ü", "Ü"],
    [{ key: "Ü", shiftKey: true }, "Shift+Ü", "Shift+Ü"],
    [{ key: "ı" }, "ı", "ı"],
    [{ key: "I", shiftKey: true }, "Shift+I", "Shift+I"],
    [{ key: "i" }, "I", "I"],
    [{ key: "İ", shiftKey: true }, "Shift+İ", "Shift+İ"],
    [{ key: "ς" }, "ς", "ς"],
    [{ key: "σ" }, "Σ", "Σ"],
    [{ key: "𞤢" }, "𞤀", "𞤀"],
    // AltGr on Windows reports Control and Alt; Option on a Mac types another character.
    [{ key: "@", altKey: true, ctrlKey: true }, "Mod+Alt+@", "Ctrl+Alt+@"],
    [{ key: "µ", altKey: true, ctrlKey: true }, "Mod+Alt+µ", "Ctrl+Alt+µ"],
    [{ key: "å", altKey: true }, "Alt+Å", "Alt+Å"],
    // Named keys, with the names older browsers gave some of them.
    [{ key: "Enter", metaKey: true }, "Mod+Enter", "Ctrl+Enter"],
    [{ key: "Escape" }, "Escape", "Esc"],
    [{ key: "Esc" }, "Escape", "Esc"],
    [{ key: "Tab", shiftKey: true }, "Shift+Tab", "Shift+Tab"],
    [{ key: "Backspace" }, "Backspace", "Backspace"],
    [{ key: "Delete", shiftKey: true }, "Shift+Delete", "Shift+Delete"],
    [{ key: "Del" }, "Delete", "Delete"],
    [{ key: "ArrowLeft", altKey: true }, "Alt+ArrowLeft", "Alt+←"],
    [{ key: "Left" }, "ArrowLeft", "←"],
    [{ key: "Spacebar" }, "Space", "Space"],
    [{ key: "PageDown" }, "PageDown", "Page Down"],
    [{ key: "Home", ctrlKey: true }, "Mod+Home", "Ctrl+Home"],
    [{ key: "F5" }, "F5", "F5"],
    [{ key: "Insert" }, "Insert", "Insert"],
    [{ key: "ContextMenu" }, "ContextMenu", "ContextMenu"],
  ])("%o is stored as %s and matches again", (pressed, stored, label) => {
    const hotkey = getEditorHotkeyFromKeyboardEvent(event(pressed));
    expect(hotkey).toBe(stored);
    expect(isEditorHotkeyValid(stored)).toBe(true);
    expect(matchesEditorHotkey(event(pressed), stored)).toBe(true);
    expect(formatEditorShortcutLabel(stored, { platform: "linux" })).toBe(label);
  });

  test("the + key of the issue runs the shortcut it recorded", () => {
    const pressed = event({ key: "+", ctrlKey: true, shiftKey: true });
    const hotkey = getEditorHotkeyFromKeyboardEvent(pressed);
    expect(hotkey).toBe("Mod+Shift+Plus");
    expect(matchesEditorHotkey(pressed, hotkey ?? "")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "=", ctrlKey: true }), "Mod+Shift+Plus")).toBe(false);
    expect(matchesEditorHotkey(event({ key: "+", metaKey: true }), "mod + plus")).toBe(true);
    expect(
      getEditorHotkeyConflicts<"zoomIn" | "add">("zoomIn", "Mod+Plus", {
        add: ["ctrl+plus"],
        zoomIn: ["Mod+Plus"],
      }),
    ).toEqual(["add"]);
    // A `+` is only ever the separator: the key has one spelling.
    expect(isEditorHotkeyValid("Mod+Shift++")).toBe(false);
  });

  test("keeps keys apart that upper case would merge", () => {
    expect(matchesEditorHotkey(event({ key: "i" }), "ı")).toBe(false);
    expect(matchesEditorHotkey(event({ key: "ı" }), "I")).toBe(false);
    expect(matchesEditorHotkey(event({ key: "s" }), "ß")).toBe(false);
    expect(matchesEditorHotkey(event({ key: "σ" }), "ς")).toBe(false);
    expect(getEditorHotkeyConflicts<"a" | "b">("a", "ı", { a: ["ı"], b: ["I"] })).toEqual([]);
  });

  test.each<Partial<KeyboardEvent> & { key: string }>([
    { key: "Shift", shiftKey: true },
    { key: "Control", ctrlKey: true },
    { key: "Alt", altKey: true },
    { key: "Meta", metaKey: true },
    { key: "AltGraph", altKey: true, ctrlKey: true },
    { key: "Shift", ctrlKey: true, shiftKey: true },
  ])("records nothing for the modifier press %o", (pressed) => {
    expect(getEditorHotkeyFromKeyboardEvent(event(pressed))).toBeNull();
  });

  test("reads key names in any letter case", () => {
    expect(matchesEditorHotkey(event({ key: "ArrowLeft" }), "arrowleft")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "PageDown" }), "pagedown")).toBe(true);
    expect(matchesEditorHotkey(event({ key: "F5" }), "f5")).toBe(true);
    expect(matchesEditorHotkey(event({ key: " " }), "SPACE")).toBe(true);
  });
});

function event(
  partial: Partial<KeyboardEvent> & { key: string },
): Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey" | "target"> {
  return {
    altKey: partial.altKey ?? false,
    ctrlKey: partial.ctrlKey ?? false,
    key: partial.key,
    metaKey: partial.metaKey ?? false,
    shiftKey: partial.shiftKey ?? false,
    target: partial.target ?? document.createElement("div"),
  };
}
