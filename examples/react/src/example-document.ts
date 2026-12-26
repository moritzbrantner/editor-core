import {
  createLocalStorageEditorStorage,
  createStableEditorJsonEquals,
  readEditorDocument,
  serializeEditorDocument,
  type EditorDocumentAdapter,
  type EditorDocumentMigrations,
} from "@moenarch/editor-core";
import type { EditorTreeAdapter } from "@moenarch/editor-core/tree";

export type Accent = "graphite" | "cobalt" | "moss" | "coral";

export type ExampleDocument = {
  accent: Accent;
  body: string;
  title: string;
  updatedAt: string;
};

/** The parts of the document a visitor can edit. */
export type ExampleField = "accent" | "body" | "title";

export const accentLabels: Record<Accent, string> = {
  graphite: "Graphite",
  cobalt: "Cobalt",
  moss: "Moss",
  coral: "Coral",
};

export const accents = Object.keys(accentLabels) as Accent[];

export const starterDocument: ExampleDocument = {
  accent: "cobalt",
  body: "Type here to change this text. Change the title above, or pick another colour. Every change appears in the history, and Undo takes it back.",
  title: "Untitled Draft",
  updatedAt: "2026-01-15T10:00:00.000Z",
};

export const exampleDocumentAdapter: EditorDocumentAdapter<ExampleDocument> = {
  format: "@moenarch/editor-core/example-document",
  schemaVersion: 2,
  normalize(document) {
    return {
      accent: document.accent,
      body: document.body,
      title: document.title,
      updatedAt: document.updatedAt,
    };
  },
  read(input, path = "") {
    if (!isRecord(input)) {
      throw new Error(`${path || "document"} must be an object`);
    }

    return {
      accent: isAccent(input.accent) ? input.accent : "cobalt",
      body: typeof input.body === "string" ? input.body : "",
      title: typeof input.title === "string" ? input.title : "Untitled Draft",
      updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : new Date().toISOString(),
    };
  },
  validate(document) {
    return document.title.trim().length === 0
      ? [{ path: "title", message: "Give the document a title." }]
      : [];
  },
};

const exampleDocumentMigrations: EditorDocumentMigrations<ExampleDocument> = {
  1: (input) => ({
    ...input,
    schemaVersion: 2,
    document: {
      ...(isRecord(input.document) ? input.document : {}),
      updatedAt: new Date().toISOString(),
    },
  }),
};

export function parseExampleDocument(input: unknown): ExampleDocument {
  return readEditorDocument(input, exampleDocumentAdapter, {
    migrations: exampleDocumentMigrations,
  });
}

export const exampleStorageKey = "@moenarch/editor-core/react-example";

export const exampleStorage = createLocalStorageEditorStorage<ExampleDocument>({
  key: exampleStorageKey,
  parse: parseExampleDocument,
  serialize: (document) => serializeEditorDocument(document, exampleDocumentAdapter),
});

export const equalsDocument = createStableEditorJsonEquals<ExampleDocument>();

export const exampleDocumentTreeAdapter: EditorTreeAdapter<ExampleDocument> = {
  getRoot(document) {
    return {
      children: [
        { id: "document.title", kind: "field", label: "Title", path: ["title"] },
        { id: "document.body", kind: "field", label: "Text", path: ["body"] },
        { id: "document.accent", kind: "field", label: "Colour", path: ["accent"] },
        { id: "document.updatedAt", kind: "field", label: "Last changed", path: ["updatedAt"] },
      ],
      expandedByDefault: true,
      id: "document",
      kind: "document",
      label: document.title || "Untitled Draft",
    };
  },
};

/** Names an undo step by comparing the documents on either side of it. */
export function describeChange(before: ExampleDocument, after: ExampleDocument): string {
  const changes = [
    before.title !== after.title ? "title" : null,
    before.body !== after.body ? "text" : null,
    before.accent !== after.accent ? `colour to ${accentLabels[after.accent]}` : null,
  ].filter((change) => change !== null);
  return `Changed ${changes.join(" and ") || "nothing visible"}`;
}

export function countWords(value: string): number {
  return value.trim().split(/\s+/u).filter(Boolean).length;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAccent(value: unknown): value is Accent {
  return typeof value === "string" && Object.hasOwn(accentLabels, value);
}
