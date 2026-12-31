/**
 * Key names shared by recording, parsing, matching and labels, so that a recorded shortcut reads
 * back as the key press that recorded it.
 *
 * The stored `Mod+…` form splits on `+` and trims spaces. The keys that type those characters are
 * therefore stored under a name: `Plus` and `Space`.
 */

/** Lowercase spelling of a key name, including older `event.key` values, to the name stored. */
const keyNames: ReadonlyMap<string, string> = new Map(
  [
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "Backspace",
    "Delete",
    "End",
    "Enter",
    "Escape",
    "Home",
    "PageDown",
    "PageUp",
    "Plus",
    "Space",
    "Tab",
  ]
    .map((name): [string, string] => [name.toLowerCase(), name])
    .concat([
      ["del", "Delete"],
      ["down", "ArrowDown"],
      ["esc", "Escape"],
      ["left", "ArrowLeft"],
      ["right", "ArrowRight"],
      ["spacebar", "Space"],
      ["up", "ArrowUp"],
    ]),
);

/** Keys that are only held to change another key. Pressed alone they are not a shortcut. */
const heldKeys: ReadonlySet<string> = new Set(["Alt", "AltGraph", "Control", "Meta", "Shift"]);

export function isEditorHeldKey(key: string): boolean {
  return heldKeys.has(key);
}

/**
 * The form in which keys are compared. It takes an `event.key` or the key of a stored shortcut,
 * and gives the same result for both.
 */
export function normalizeEditorKey(key: string): string {
  if (key === "+") {
    return "Plus";
  }
  // Whatever the space bar types, such as the no-break space of Option+Space on a Mac.
  if (key !== "" && key.trim() === "") {
    return "Space";
  }
  if (isSingleCharacter(key)) {
    const lower = key.toLowerCase();
    // `İ` lowers to two characters, which a key press never sends: such a key keeps its spelling.
    return isSingleCharacter(lower) ? lower : key;
  }
  return keyNames.get(key.toLowerCase()) ?? capitalize(key);
}

/**
 * Writes a normalized key for the stored form: letters in upper case where that reads back as the
 * same key. `ß` and `ı` stay as they are, because `SS` and `I` are other keys.
 */
export function formatEditorKey(key: string): string {
  if (!isSingleCharacter(key)) {
    return key;
  }
  const upper = key.toUpperCase();
  return normalizeEditorKey(upper) === key ? upper : key;
}

function isSingleCharacter(key: string): boolean {
  const first = key.codePointAt(0);
  return first !== undefined && key.length === String.fromCodePoint(first).length;
}

function capitalize(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}
