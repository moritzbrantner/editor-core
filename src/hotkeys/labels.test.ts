import { afterEach, describe, expect, test, vi } from "vitest";
import {
  formatEditorShortcutLabel,
  formatEditorShortcutSpokenLabel,
  getEditorShortcutPlatform,
} from "../hotkeys.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shortcut labels", () => {
  test.each([
    ["Mod+D", "⌘D", "Ctrl+D"],
    ["mod + shift + z", "⇧⌘Z", "Ctrl+Shift+Z"],
    ["Shift+Mod+G", "⇧⌘G", "Ctrl+Shift+G"],
    ["Mod+Alt+S", "⌥⌘S", "Ctrl+Alt+S"],
    ["Ctrl+Option+Shift+Cmd+K", "⌃⌥⇧⌘K", "Win+Ctrl+Alt+Shift+K"],
    ["Mod+Enter", "⌘↩", "Ctrl+Enter"],
    ["Mod+Backspace", "⌘⌫", "Ctrl+Backspace"],
    ["Delete", "⌦", "Delete"],
    ["Mod+ArrowUp", "⌘↑", "Ctrl+↑"],
    ["Shift+left", "⇧←", "Shift+←"],
    ["Escape", "Esc", "Esc"],
    ["Mod+=", "⌘=", "Ctrl+="],
    ["Mod+Shift+Plus", "⇧⌘+", "Ctrl+Shift++"],
    ["Mod+ß", "⌘ß", "Ctrl+ß"],
    ["Mod+d", "⌘D", "Ctrl+D"],
    ["pagedown", "Page Down", "Page Down"],
    ["Mod+f5", "⌘F5", "Ctrl+F5"],
    ["Alt+Home", "⌥Home", "Alt+Home"],
    ["F2", "F2", "F2"],
    ["", "", ""],
  ])("writes %s as %s on Apple keyboards and %s on Windows", (shortcut, apple, windows) => {
    expect(formatEditorShortcutLabel(shortcut, { platform: "apple" })).toBe(apple);
    expect(formatEditorShortcutLabel(shortcut, { platform: "windows" })).toBe(windows);
  });

  test("names the Meta key per platform and writes a repeated modifier once", () => {
    expect(formatEditorShortcutLabel("Meta+K", { platform: "linux" })).toBe("Super+K");
    expect(formatEditorShortcutLabel("Mod+Ctrl+K", { platform: "linux" })).toBe("Ctrl+K");
    expect(formatEditorShortcutLabel("Mod+Ctrl+K", { platform: "apple" })).toBe("⌃⌘K");
  });

  test.each([
    ["Mod+D", "Command D", "Control D"],
    ["Mod+Alt+S", "Option Command S", "Control Alt S"],
    ["Mod+ArrowUp", "Command Up Arrow", "Control Up Arrow"],
    ["Mod+-", "Command Minus", "Control Minus"],
    ["Mod+Shift+Plus", "Shift Command Plus", "Control Shift Plus"],
    ["Shift+?", "Shift Question Mark", "Shift Question Mark"],
    ["esc", "Escape", "Escape"],
    ["Mod+Backspace", "Command Backspace", "Control Backspace"],
  ])("speaks %s as %s on Apple keyboards and %s on Windows", (shortcut, apple, windows) => {
    expect(formatEditorShortcutSpokenLabel(shortcut, { platform: "apple" })).toBe(apple);
    expect(formatEditorShortcutSpokenLabel(shortcut, { platform: "windows" })).toBe(windows);
  });

  test.each([
    [{ platform: "MacIntel" }, "apple", "⌘D"],
    [{ platform: "iPhone" }, "apple", "⌘D"],
    [{ platform: "Win32" }, "windows", "Ctrl+D"],
    [{ platform: "Linux x86_64" }, "linux", "Ctrl+D"],
    [{ platform: "", userAgentData: { platform: "macOS" } }, "apple", "⌘D"],
    [{ platform: "", userAgent: "Mozilla/5.0 (Windows NT 10.0)" }, "windows", "Ctrl+D"],
  ])("uses the reader's own platform: %o", (navigator, platform, label) => {
    vi.stubGlobal("navigator", navigator);
    expect(getEditorShortcutPlatform()).toBe(platform);
    expect(formatEditorShortcutLabel("Mod+D")).toBe(label);
  });

  test("falls back to words without a navigator", () => {
    vi.stubGlobal("navigator", undefined);
    expect(formatEditorShortcutLabel("Mod+D")).toBe("Ctrl+D");
  });
});
