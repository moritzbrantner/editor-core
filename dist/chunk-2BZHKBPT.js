// src/hotkeys/keys.ts
var keyNames = new Map(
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
    "Tab"
  ].map((name) => [name.toLowerCase(), name]).concat([
    ["del", "Delete"],
    ["down", "ArrowDown"],
    ["esc", "Escape"],
    ["left", "ArrowLeft"],
    ["right", "ArrowRight"],
    ["spacebar", "Space"],
    ["up", "ArrowUp"]
  ])
);
var heldKeys = /* @__PURE__ */ new Set(["Alt", "AltGraph", "Control", "Meta", "Shift"]);
function isEditorHeldKey(key) {
  return heldKeys.has(key);
}
function normalizeEditorKey(key) {
  if (key === "+") {
    return "Plus";
  }
  if (key !== "" && key.trim() === "") {
    return "Space";
  }
  if (isSingleCharacter(key)) {
    const lower = key.toLowerCase();
    return isSingleCharacter(lower) ? lower : key;
  }
  return keyNames.get(key.toLowerCase()) ?? capitalize(key);
}
function formatEditorKey(key) {
  if (!isSingleCharacter(key)) {
    return key;
  }
  const upper = key.toUpperCase();
  return normalizeEditorKey(upper) === key ? upper : key;
}
function isSingleCharacter(key) {
  const first = key.codePointAt(0);
  return first !== void 0 && key.length === String.fromCodePoint(first).length;
}
function capitalize(key) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

// src/hotkeys/labels.ts
var modifierAliases = {
  alt: "alt",
  cmd: "meta",
  command: "meta",
  control: "ctrl",
  ctrl: "ctrl",
  meta: "meta",
  mod: "mod",
  option: "alt",
  shift: "shift"
};
var platformModifiers = {
  apple: [
    ["ctrl", "\u2303", "Control"],
    ["alt", "\u2325", "Option"],
    ["shift", "\u21E7", "Shift"],
    ["meta", "\u2318", "Command"]
  ],
  windows: [
    ["meta", "Win", "Windows"],
    ["ctrl", "Ctrl", "Control"],
    ["alt", "Alt", "Alt"],
    ["shift", "Shift", "Shift"]
  ],
  linux: [
    ["meta", "Super", "Super"],
    ["ctrl", "Ctrl", "Control"],
    ["alt", "Alt", "Alt"],
    ["shift", "Shift", "Shift"]
  ]
};
var keyNames2 = /* @__PURE__ */ new Map([
  ["ArrowDown", { label: "\u2193", spoken: "Down Arrow" }],
  ["ArrowLeft", { label: "\u2190", spoken: "Left Arrow" }],
  ["ArrowRight", { label: "\u2192", spoken: "Right Arrow" }],
  ["ArrowUp", { label: "\u2191", spoken: "Up Arrow" }],
  ["Backspace", { apple: "\u232B", label: "Backspace", spoken: "Backspace" }],
  ["Delete", { apple: "\u2326", label: "Delete", spoken: "Delete" }],
  ["Enter", { apple: "\u21A9", label: "Enter", spoken: "Enter" }],
  ["Escape", { label: "Esc", spoken: "Escape" }],
  ["PageDown", { label: "Page Down", spoken: "Page Down" }],
  ["PageUp", { label: "Page Up", spoken: "Page Up" }],
  ["Plus", { label: "+", spoken: "Plus" }],
  ["Space", { label: "Space", spoken: "Space" }],
  ["Tab", { apple: "\u21E5", label: "Tab", spoken: "Tab" }]
]);
var spokenCharacters = {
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
  "`": "Backtick"
};
function getEditorShortcutPlatform() {
  if (typeof navigator === "undefined") {
    return "linux";
  }
  const { userAgentData } = navigator;
  const name = userAgentData?.platform || navigator.platform || navigator.userAgent || "";
  if (/mac|iphone|ipad|ipod|darwin/iu.test(name)) {
    return "apple";
  }
  return /win/iu.test(name) ? "windows" : "linux";
}
function formatEditorShortcutLabel(shortcut, options = {}) {
  const platform = options.platform ?? getEditorShortcutPlatform();
  const { keys, modifiers } = readShortcut(shortcut, platform);
  const keyLabel = keys.map((key) => {
    const name = keyNames2.get(key);
    return (platform === "apple" ? name?.apple : void 0) ?? name?.label ?? formatEditorKey(key);
  }).join("+");
  const parts = [...modifiers.map(([, label]) => label), keyLabel].filter(Boolean);
  return parts.join(platform === "apple" ? "" : "+");
}
function formatEditorShortcutSpokenLabel(shortcut, options = {}) {
  const platform = options.platform ?? getEditorShortcutPlatform();
  const { keys, modifiers } = readShortcut(shortcut, platform);
  return [
    ...modifiers.map(([, , spoken]) => spoken),
    ...keys.map(
      (key) => keyNames2.get(key)?.spoken ?? spokenCharacters[key] ?? formatEditorKey(key)
    )
  ].join(" ");
}
function readShortcut(shortcut, platform) {
  const held = /* @__PURE__ */ new Set();
  const keys = [];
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
    modifiers: platformModifiers[platform].filter(([modifier]) => held.has(modifier))
  };
}

// src/hotkeys.ts
function matchesEditorHotkey(event, hotkey) {
  const parsed = parseEditorHotkey(hotkey);
  if (!parsed) {
    return false;
  }
  const eventKey = normalizeEditorKey(event.key);
  if (parsed.key !== eventKey) {
    return false;
  }
  const hasMod = event.metaKey || event.ctrlKey;
  if (parsed.mod) {
    return hasMod && event.altKey === parsed.alt && event.shiftKey === parsed.shift && (!parsed.ctrl || event.ctrlKey) && (!parsed.meta || event.metaKey);
  }
  return event.altKey === parsed.alt && event.ctrlKey === parsed.ctrl && event.metaKey === parsed.meta && event.shiftKey === parsed.shift;
}
function isEditorEditableTarget(target) {
  if (!target || typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  return tagName === "input" || tagName === "select" || tagName === "textarea" || target.isContentEditable || Boolean(target.closest("[contenteditable='true']"));
}
function getEditorHotkeyFromKeyboardEvent(event) {
  if (event.key === "" || isEditorHeldKey(event.key)) {
    return null;
  }
  const parts = [];
  if (event.metaKey || event.ctrlKey) {
    parts.push("Mod");
  }
  if (event.altKey) {
    parts.push("Alt");
  }
  if (event.shiftKey) {
    parts.push("Shift");
  }
  parts.push(formatEditorKey(normalizeEditorKey(event.key)));
  return parts.join("+");
}
function resolveEditorHotkeys(defaults, overrides = {}) {
  return Object.fromEntries(
    Object.entries(defaults).map(([id, hotkeys]) => [
      id,
      overrides[id] ?? hotkeys
    ])
  );
}
function getEditorHotkeyConflicts(id, hotkey, hotkeys, definitions = []) {
  const canonical = canonicalEditorHotkey(hotkey);
  if (!canonical) {
    return [];
  }
  const disabledIds = new Set(
    definitions.filter((definition) => definition.disabled).map(({ id: id2 }) => id2)
  );
  const conflicts = [];
  for (const [candidateId, candidateHotkeys] of Object.entries(hotkeys)) {
    if (candidateId === id || disabledIds.has(candidateId)) {
      continue;
    }
    if (candidateHotkeys.some((candidate) => canonicalEditorHotkey(candidate) === canonical)) {
      conflicts.push(candidateId);
    }
  }
  return conflicts;
}
function isEditorHotkeyValid(hotkey) {
  return parseEditorHotkey(hotkey) !== null;
}
function canonicalEditorHotkey(hotkey) {
  const parsed = parseEditorHotkey(hotkey);
  if (!parsed) {
    return null;
  }
  const modifiers = [
    parsed.mod || parsed.ctrl || parsed.meta ? "Mod" : void 0,
    parsed.alt ? "Alt" : void 0,
    parsed.shift ? "Shift" : void 0
  ].filter(Boolean);
  return [...modifiers, formatEditorKey(parsed.key)].join("+");
}
function parseEditorHotkey(hotkey) {
  const parts = hotkey.split("+").map((part) => part.trim()).filter(Boolean);
  const parsed = {
    alt: false,
    ctrl: false,
    key: "",
    meta: false,
    mod: false,
    shift: false
  };
  for (const part of parts) {
    const normalized = part.toLowerCase();
    if (normalized === "mod") {
      parsed.mod = true;
      continue;
    }
    if (normalized === "ctrl" || normalized === "control") {
      parsed.ctrl = true;
      continue;
    }
    if (normalized === "cmd" || normalized === "command" || normalized === "meta") {
      parsed.meta = true;
      continue;
    }
    if (normalized === "alt" || normalized === "option") {
      parsed.alt = true;
      continue;
    }
    if (normalized === "shift") {
      parsed.shift = true;
      continue;
    }
    if (parsed.key) {
      return null;
    }
    parsed.key = normalizeEditorKey(part);
  }
  return parsed.key ? parsed : null;
}

export {
  getEditorShortcutPlatform,
  formatEditorShortcutLabel,
  formatEditorShortcutSpokenLabel,
  matchesEditorHotkey,
  isEditorEditableTarget,
  getEditorHotkeyFromKeyboardEvent,
  resolveEditorHotkeys,
  getEditorHotkeyConflicts,
  isEditorHotkeyValid,
  parseEditorHotkey
};
