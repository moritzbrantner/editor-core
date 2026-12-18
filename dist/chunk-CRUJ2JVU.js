// src/browser.ts
function ensureEditorJsonFilename(filename) {
  return filename.toLowerCase().endsWith(".json") ? filename : `${filename}.json`;
}
function downloadEditorJson(value, options = {}) {
  const { adapter = createBrowserDownloadAdapter(), ...downloadOptions } = options;
  adapter.downloadJson(value, downloadOptions);
}
function createBrowserDownloadAdapter() {
  return {
    downloadJson(value, options = {}) {
      if (typeof document === "undefined" || typeof URL === "undefined") {
        return;
      }
      const filename = ensureEditorJsonFilename(options.filename ?? "editor-document.json");
      const spacing = options.pretty === false ? void 0 : typeof options.pretty === "number" ? options.pretty : 2;
      const blob = new Blob([`${JSON.stringify(value, null, spacing)}
`], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    }
  };
}
async function readEditorJsonFile(file, options = {}) {
  const input = JSON.parse(await file.text());
  return options.parse ? options.parse(input) : input;
}
function createLocalStorageEditorStorage(options) {
  return {
    load() {
      const storage = resolveStorage(options.storage);
      if (!storage) {
        return null;
      }
      try {
        const raw = storage.getItem(options.key);
        if (!raw) {
          return null;
        }
        const parsed = JSON.parse(raw);
        return options.parse ? options.parse(parsed) : parsed;
      } catch (error) {
        options.onError?.(error, { key: options.key, operation: "storage-load" });
        throw error;
      }
    },
    save(value) {
      const storage = resolveStorage(options.storage);
      if (!storage) {
        return;
      }
      try {
        storage.setItem(
          options.key,
          JSON.stringify(options.serialize ? options.serialize(value) : value)
        );
      } catch (error) {
        options.onError?.(error, { key: options.key, operation: "storage-save" });
        throw error;
      }
    }
  };
}
async function loadEditorStorage(storage, fallback, options = {}) {
  try {
    const value = await storage.load();
    if (value === null) {
      return fallback;
    }
    return options.normalize ? options.normalize(value) : value;
  } catch (error) {
    options.onError?.(error, { operation: "storage-load" });
    return fallback;
  }
}
async function saveEditorStorage(storage, value, options = {}) {
  try {
    await storage.save(options.normalize ? options.normalize(value) : value);
  } catch (error) {
    options.onError?.(error, { operation: "storage-save" });
    throw error;
  }
}
async function writeEditorClipboardJson(payload, options = {}) {
  const text = JSON.stringify(payload);
  const adapter = options.adapter ?? createBrowserClipboardAdapter();
  try {
    return await adapter.writeText(text);
  } catch {
    if (options.fallback) {
      options.fallback.text = text;
    }
    return false;
  }
}
async function readEditorClipboardJson(options = {}) {
  let text;
  const adapter = options.adapter ?? createBrowserClipboardAdapter();
  try {
    text = await adapter.readText();
  } catch (error) {
    options.onError?.(error, { operation: "clipboard-read" });
    text = options.fallback?.text;
  }
  text ??= options.fallback?.text;
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    options.onError?.(error, { operation: "clipboard-read" });
    if (options.fallback?.text && options.fallback.text !== text) {
      try {
        return JSON.parse(options.fallback.text);
      } catch (fallbackError) {
        options.onError?.(fallbackError, { operation: "clipboard-read" });
      }
    }
    return null;
  }
}
function createBrowserClipboardAdapter(fallback) {
  return {
    async readText() {
      try {
        if (!navigator.clipboard?.readText) {
          throw new Error("Clipboard is unavailable");
        }
        return await navigator.clipboard.readText();
      } catch (error) {
        if (fallback) {
          return fallback.text ?? null;
        }
        throw error;
      }
    },
    async writeText(text) {
      try {
        if (!navigator.clipboard?.writeText) {
          throw new Error("Clipboard is unavailable");
        }
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        if (fallback) {
          fallback.text = text;
          return false;
        }
        throw error;
      }
    }
  };
}
function resolveStorage(storage) {
  if (storage) {
    return storage;
  }
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage;
}

export {
  ensureEditorJsonFilename,
  downloadEditorJson,
  createBrowserDownloadAdapter,
  readEditorJsonFile,
  createLocalStorageEditorStorage,
  loadEditorStorage,
  saveEditorStorage,
  writeEditorClipboardJson,
  readEditorClipboardJson,
  createBrowserClipboardAdapter
};
