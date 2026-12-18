type EditorJsonPrimitive = string | number | boolean | null;
type EditorJsonValue = EditorJsonPrimitive | EditorJsonObject | EditorJsonValue[];
type EditorJsonObject = {
    [key: string]: EditorJsonValue;
};
declare function isEditorRecord(value: unknown): value is Record<string, unknown>;
declare function sortEditorJsonValue(value: unknown): unknown;
declare function stableEditorJsonStringify(value: unknown): string;
declare function stableEditorJsonFingerprint(value: unknown): string;
declare function createStableEditorJsonEquals<T>(): (left: T, right: T) => boolean;

export { type EditorJsonObject, type EditorJsonPrimitive, type EditorJsonValue, createStableEditorJsonEquals, isEditorRecord, sortEditorJsonValue, stableEditorJsonFingerprint, stableEditorJsonStringify };
