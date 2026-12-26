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
var arrowLeft = { label: "\u2190", spoken: "Left Arrow" };
var arrowRight = { label: "\u2192", spoken: "Right Arrow" };
var arrowUp = { label: "\u2191", spoken: "Up Arrow" };
var arrowDown = { label: "\u2193", spoken: "Down Arrow" };
var deleteKey = { apple: "\u2326", label: "Delete", spoken: "Delete" };
var escapeKey = { label: "Esc", spoken: "Escape" };
var spaceKey = { label: "Space", spoken: "Space" };
var keyNames = {
  arrowdown: arrowDown,
  arrowleft: arrowLeft,
  arrowright: arrowRight,
  arrowup: arrowUp,
  backspace: { apple: "\u232B", label: "Backspace", spoken: "Backspace" },
  del: deleteKey,
  delete: deleteKey,
  down: arrowDown,
  enter: { apple: "\u21A9", label: "Enter", spoken: "Enter" },
  esc: escapeKey,
  escape: escapeKey,
  left: arrowLeft,
  pagedown: { label: "Page Down", spoken: "Page Down" },
  pageup: { label: "Page Up", spoken: "Page Up" },
  right: arrowRight,
  space: spaceKey,
  spacebar: spaceKey,
  tab: { apple: "\u21E5", label: "Tab", spoken: "Tab" },
  up: arrowUp
};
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
    const name = keyNames[key.toLowerCase()];
    return (platform === "apple" ? name?.apple : void 0) ?? name?.label ?? capitalize(key);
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
      (key) => keyNames[key.toLowerCase()]?.spoken ?? spokenCharacters[key] ?? capitalize(key)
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
      keys.push(part);
    }
  }
  return {
    keys,
    modifiers: platformModifiers[platform].filter(([modifier]) => held.has(modifier))
  };
}
function capitalize(key) {
  return key.charAt(0).toUpperCase() + key.slice(1);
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
  parts.push(formatEditorShortcutPart(normalizeEditorKey(event.key)));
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
  return [...modifiers, formatEditorShortcutPart(parsed.key)].join("+");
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
function normalizeEditorKey(key) {
  if (key === " ") {
    return "Space";
  }
  const normalized = key.length === 1 ? key.toLowerCase() : key;
  const aliases = {
    spacebar: "Space",
    esc: "Escape",
    del: "Delete",
    left: "ArrowLeft",
    right: "ArrowRight",
    up: "ArrowUp",
    down: "ArrowDown"
  };
  const alias = aliases[normalized.toLowerCase()];
  if (alias) {
    return alias;
  }
  if (normalized.length === 1) {
    return normalized;
  }
  const known = /* @__PURE__ */ new Set([
    "Space",
    "Delete",
    "Backspace",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
    "Enter",
    "Escape",
    "Tab"
  ]);
  const title = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  return known.has(title) ? title : normalized;
}
function formatEditorShortcutPart(part) {
  const normalized = part.toLowerCase();
  const labels = {
    mod: "Mod",
    ctrl: "Ctrl",
    control: "Ctrl",
    cmd: "Meta",
    command: "Meta",
    meta: "Meta",
    alt: "Alt",
    option: "Alt",
    shift: "Shift",
    space: "Space",
    delete: "Delete",
    backspace: "Backspace",
    arrowleft: "ArrowLeft",
    arrowright: "ArrowRight",
    arrowup: "ArrowUp",
    arrowdown: "ArrowDown",
    home: "Home",
    end: "End"
  };
  if (labels[normalized]) {
    return labels[normalized];
  }
  return part.length === 1 ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1);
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
