type EditorPatchPath = readonly (string | number)[];
type EditorPatchOperation = {
    op: "add";
    path: EditorPatchPath;
    value: unknown;
} | {
    op: "remove";
    path: EditorPatchPath;
    oldValue?: unknown;
} | {
    op: "replace";
    path: EditorPatchPath;
    value: unknown;
    oldValue?: unknown;
};
type EditorPatch = readonly EditorPatchOperation[];
type DiffEditorJsonOptions = {
    equals?: (left: unknown, right: unknown) => boolean;
    includeOldValues?: boolean;
};
type ApplyEditorPatchOptions = {
    strict?: boolean;
};
declare function diffEditorJson(left: unknown, right: unknown, options?: DiffEditorJsonOptions): EditorPatch;
declare function applyEditorPatch(value: unknown, patch: EditorPatch, options?: ApplyEditorPatchOptions): unknown;
declare function invertEditorPatch(patch: EditorPatch): EditorPatch;
declare function isEditorPatchEmpty(patch: EditorPatch): boolean;

export { type ApplyEditorPatchOptions, type DiffEditorJsonOptions, type EditorPatch, type EditorPatchOperation, type EditorPatchPath, applyEditorPatch, diffEditorJson, invertEditorPatch, isEditorPatchEmpty };
