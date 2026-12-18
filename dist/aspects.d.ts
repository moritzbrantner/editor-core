type EditorChangeOrigin = {
    actorId?: string;
    clientId?: string;
    source?: string;
    timestamp?: string;
    transactionId?: string;
    metadata?: Record<string, unknown>;
};
type EditorAspectContext<TDocument> = {
    readonly document: TDocument;
    readonly origin?: EditorChangeOrigin;
    readonly revision: number;
};
/**
 * A derived value that can be recomputed from a document revision.
 *
 * Aspects are useful for cached editor metadata such as validation summaries, word counts, or
 * indexing state that should report whether it changed since the previous snapshot.
 */
type EditorAspectDefinition<TDocument, TValue> = {
    id: string;
    label?: string;
    derive: (context: EditorAspectContext<TDocument>) => TValue;
    equals?(left: TValue, right: TValue): boolean;
};
type EditorResolvedAspect<TValue> = {
    readonly id: string;
    readonly label?: string;
    readonly value: TValue;
    readonly changed: boolean;
};
type ResolveEditorAspectsOptions<TDocument> = {
    origin?: EditorChangeOrigin;
    previous?: EditorAspectSnapshot<TDocument>;
    revision?: number;
};
type EditorAspectSnapshot<TDocument> = {
    readonly document: TDocument;
    readonly origin?: EditorChangeOrigin;
    readonly revision: number;
    readonly aspects: Readonly<Record<string, EditorResolvedAspect<unknown>>>;
};
declare function createEditorAspect<TDocument, TValue>(definition: EditorAspectDefinition<TDocument, TValue>): EditorAspectDefinition<TDocument, TValue>;
declare function resolveEditorAspects<TDocument>(document: TDocument, definitions: readonly EditorAspectDefinition<TDocument, unknown>[], options?: ResolveEditorAspectsOptions<TDocument>): EditorAspectSnapshot<TDocument>;
declare function getEditorResolvedAspect<TValue>(snapshot: EditorAspectSnapshot<unknown>, id: string): EditorResolvedAspect<TValue> | null;

export { type EditorAspectContext, type EditorAspectDefinition, type EditorAspectSnapshot, type EditorChangeOrigin, type EditorResolvedAspect, type ResolveEditorAspectsOptions, createEditorAspect, getEditorResolvedAspect, resolveEditorAspects };
