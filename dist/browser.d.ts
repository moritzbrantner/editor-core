type DownloadEditorJsonOptions = {
    adapter?: EditorDownloadAdapter;
    filename?: string;
    pretty?: boolean | number;
};
type ReadEditorJsonFileOptions<TValue> = {
    parse?: (input: unknown) => TValue;
};
type EditorBrowserErrorContext = {
    operation: "clipboard-read";
} | {
    key?: string;
    operation: "storage-load";
} | {
    key?: string;
    operation: "storage-save";
};
type EditorBrowserErrorHandler = (error: unknown, context: EditorBrowserErrorContext) => void;
type EditorStorageAdapter<TValue> = {
    load: () => TValue | null | Promise<TValue | null>;
    save: (value: TValue) => void | Promise<void>;
};
type EditorDownloadAdapter = {
    downloadJson(value: unknown, options?: DownloadEditorJsonOptions): void;
};
type EditorClipboardAdapter = {
    readText(): Promise<string | null>;
    writeText(text: string): Promise<boolean>;
};
type LocalStorageEditorStorageOptions<TValue> = {
    key: string;
    storage?: Storage;
    parse?: (input: unknown) => TValue;
    serialize?: (value: TValue) => unknown;
    onError?: EditorBrowserErrorHandler;
};
type EditorClipboardFallback = {
    text?: string | null;
};
type EditorClipboardJsonOptions = {
    adapter?: EditorClipboardAdapter;
    fallback?: EditorClipboardFallback;
    onError?: EditorBrowserErrorHandler;
};
type LoadEditorStorageOptions<TValue> = {
    normalize?: (value: TValue) => TValue;
    onError?: EditorBrowserErrorHandler;
};
type SaveEditorStorageOptions<TValue> = {
    normalize?: (value: TValue) => TValue;
    onError?: EditorBrowserErrorHandler;
};
declare function ensureEditorJsonFilename(filename: string): string;
declare function downloadEditorJson(value: unknown, options?: DownloadEditorJsonOptions): void;
declare function createBrowserDownloadAdapter(): EditorDownloadAdapter;
declare function readEditorJsonFile<TValue = unknown>(file: Blob, options?: ReadEditorJsonFileOptions<TValue>): Promise<TValue>;
declare function createLocalStorageEditorStorage<TValue>(options: LocalStorageEditorStorageOptions<TValue>): EditorStorageAdapter<TValue>;
declare function loadEditorStorage<TValue>(storage: EditorStorageAdapter<TValue>, fallback: TValue, options?: LoadEditorStorageOptions<TValue>): Promise<TValue>;
declare function saveEditorStorage<TValue>(storage: EditorStorageAdapter<TValue>, value: TValue, options?: SaveEditorStorageOptions<TValue>): Promise<void>;
declare function writeEditorClipboardJson(payload: unknown, options?: EditorClipboardJsonOptions): Promise<boolean>;
declare function readEditorClipboardJson<TValue = unknown>(options?: EditorClipboardJsonOptions): Promise<TValue | null>;
declare function createBrowserClipboardAdapter(fallback?: EditorClipboardFallback): EditorClipboardAdapter;

export { type DownloadEditorJsonOptions, type EditorBrowserErrorContext, type EditorBrowserErrorHandler, type EditorClipboardAdapter, type EditorClipboardFallback, type EditorClipboardJsonOptions, type EditorDownloadAdapter, type EditorStorageAdapter, type LoadEditorStorageOptions, type LocalStorageEditorStorageOptions, type ReadEditorJsonFileOptions, type SaveEditorStorageOptions, createBrowserClipboardAdapter, createBrowserDownloadAdapter, createLocalStorageEditorStorage, downloadEditorJson, ensureEditorJsonFilename, loadEditorStorage, readEditorClipboardJson, readEditorJsonFile, saveEditorStorage, writeEditorClipboardJson };
