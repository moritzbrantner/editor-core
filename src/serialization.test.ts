import { describe, expect, test } from "vitest";
import {
  EditorJsonParseError,
  EditorMigrationError,
  joinEditorParsePath,
  migrateEditorDocument,
  parseEditorDocumentJson,
  readEditorDocument,
  readOptionalEditorInput,
  requireEditorArray,
  requireEditorBoolean,
  requireEditorFiniteNumber,
  requireEditorRecord,
  requireEditorString,
  requireEditorStringArray,
  serializeEditorDocument,
  throwEditorParseIssue,
  type EditorDocumentAdapter,
} from "./serialization.js";

type Document = { nodes: string[] };

const adapter: EditorDocumentAdapter<Document> = {
  format: "@example/editor/document",
  schemaVersion: 2,
  normalize: (document) => ({ nodes: [...document.nodes].sort() }),
  read(input, path = "") {
    if (!input || typeof input !== "object" || !Array.isArray((input as Document).nodes)) {
      throw new EditorJsonParseError([{ path: `${path}.nodes`, message: "Expected nodes array." }]);
    }
    return { nodes: (input as Document).nodes.map(String) };
  },
  validate(document) {
    return document.nodes.includes("invalid") ? [{ path: "nodes", message: "Invalid node." }] : [];
  },
  unwrapLegacyEnvelope(input) {
    return input.legacy === true ? input.document : undefined;
  },
};

describe("serialization", () => {
  test("serializes new envelopes and reads raw legacy documents", () => {
    const serialized = serializeEditorDocument({ nodes: ["b", "a"] }, adapter, {
      exportedAt: false,
      metadata: { source: "test" },
    });

    expect(serialized).toEqual({
      document: { nodes: ["a", "b"] },
      format: "@example/editor/document",
      metadata: { source: "test" },
      schemaVersion: 2,
    });
    expect(readEditorDocument({ nodes: ["b", "a"] }, adapter)).toEqual({ nodes: ["a", "b"] });
  });

  test("reads current and legacy envelopes", () => {
    expect(
      readEditorDocument(
        { format: adapter.format, schemaVersion: 2, document: { nodes: ["node"] } },
        adapter,
      ),
    ).toEqual({ nodes: ["node"] });
    expect(readEditorDocument({ legacy: true, document: { nodes: ["legacy"] } }, adapter)).toEqual({
      nodes: ["legacy"],
    });
  });

  test("parses JSON, reports validation issues, and rejects unsupported migrations", () => {
    expect(parseEditorDocumentJson('{"nodes":["node"]}', adapter)).toEqual({ nodes: ["node"] });
    expect(() => readEditorDocument({ nodes: ["invalid"] }, adapter)).toThrow(EditorJsonParseError);
    expect(() =>
      readEditorDocument(
        { format: adapter.format, schemaVersion: 3, document: { nodes: [] } },
        adapter,
      ),
    ).toThrow(EditorMigrationError);
  });

  test("applies explicit migrations by schema version", () => {
    expect(
      readEditorDocument(
        { format: adapter.format, schemaVersion: 1, document: { values: ["migrated"] } },
        adapter,
        {
          migrations: {
            1: (input) => ({
              ...input,
              schemaVersion: 2,
              document: { nodes: (input.document as { values: string[] }).values },
            }),
          },
        },
      ),
    ).toEqual({ nodes: ["migrated"] });
  });

  test("migrates serialized envelopes directly", () => {
    const migrated = migrateEditorDocument(
      { format: adapter.format, schemaVersion: 1, document: { values: ["direct"] } },
      adapter,
      {
        1: (input) => ({
          ...input,
          schemaVersion: 2,
          document: { nodes: (input.document as { values: string[] }).values },
        }),
      },
    );

    expect(migrated).toEqual({
      document: { nodes: ["direct"] },
      format: adapter.format,
      schemaVersion: 2,
    });
    expect(migrateEditorDocument({ nodes: ["raw"] }, adapter)).toEqual({ nodes: ["raw"] });
    expect(migrateEditorDocument(null, adapter)).toBeNull();
  });

  test("applies migration chains", () => {
    expect(
      readEditorDocument(
        { format: adapter.format, schemaVersion: 0, document: { items: ["chain"] } },
        adapter,
        {
          migrations: {
            0: (input) => ({
              ...input,
              schemaVersion: 1,
              document: { values: (input.document as { items: string[] }).items },
            }),
            1: (input) => ({
              ...input,
              schemaVersion: 2,
              document: { nodes: (input.document as { values: string[] }).values },
            }),
          },
        },
      ),
    ).toEqual({ nodes: ["chain"] });
  });

  test("rejects migration cycles", () => {
    expect(() =>
      readEditorDocument(
        { format: adapter.format, schemaVersion: 1, document: { values: ["loop"] } },
        adapter,
        {
          migrations: {
            1: (input) => input,
          },
        },
      ),
    ).toThrow("Migration cycle detected");
  });

  test("does not mutate provided migration cycle tracking set", () => {
    const seenVersions = new Set(["prefilled"]);

    expect(
      migrateEditorDocument(
        { format: adapter.format, schemaVersion: 1, document: { values: ["direct"] } },
        adapter,
        {
          1: (input) => ({
            ...input,
            schemaVersion: 2,
            document: { nodes: (input.document as { values: string[] }).values },
          }),
        },
        seenVersions,
      ),
    ).toEqual({
      document: { nodes: ["direct"] },
      format: adapter.format,
      schemaVersion: 2,
    });
    expect([...seenVersions]).toEqual(["prefilled"]);
  });

  test("supports migrations that return raw documents", () => {
    expect(
      readEditorDocument(
        { format: adapter.format, schemaVersion: 1, document: { values: ["raw"] } },
        adapter,
        {
          migrations: {
            1: () => ({ nodes: ["raw"] }),
          },
        },
      ),
    ).toEqual({ nodes: ["raw"] });
  });

  test("unwraps legacy envelopes before serialized migration handling", () => {
    expect(
      readEditorDocument(
        {
          document: { nodes: ["legacy-first"] },
          format: adapter.format,
          legacy: true,
          schemaVersion: 1,
        },
        adapter,
        {
          migrations: {
            1: () => {
              throw new Error("Migration should not run for legacy envelopes");
            },
          },
        },
      ),
    ).toEqual({ nodes: ["legacy-first"] });
  });

  test("runs legacy unwrap before migration handling at every migration step", () => {
    const laterMigration = () => {
      throw new Error("Later migration should not run for legacy envelopes");
    };

    expect(
      readEditorDocument(
        { format: adapter.format, schemaVersion: 0, document: { values: ["legacy-step"] } },
        adapter,
        {
          migrations: {
            0: (input) => ({
              ...input,
              document: { nodes: ["legacy-step"] },
              legacy: true,
              schemaVersion: 1,
            }),
            1: laterMigration,
          },
        },
      ),
    ).toEqual({ nodes: ["legacy-step"] });
  });

  test("reads documents without validator without creating issues", () => {
    const adapterWithoutValidator: EditorDocumentAdapter<Document> = {
      format: adapter.format,
      normalize: adapter.normalize,
      read: adapter.read,
      schemaVersion: adapter.schemaVersion,
    };

    expect(
      readEditorDocument(
        { format: adapter.format, schemaVersion: 2, document: { nodes: ["node"] } },
        adapterWithoutValidator,
      ),
    ).toEqual({ nodes: ["node"] });
  });
});

function captureParseIssues(read: () => unknown) {
  try {
    read();
  } catch (error) {
    if (error instanceof EditorJsonParseError) {
      return error.issues;
    }
    throw error;
  }
  throw new Error("Expected an EditorJsonParseError.");
}

describe("path-addressed input readers", () => {
  test("joins dotted parse paths from an empty or populated root", () => {
    expect(joinEditorParsePath("", "tracks")).toBe("tracks");
    expect(joinEditorParsePath("tracks", 0)).toBe("tracks.0");
    expect(joinEditorParsePath("tracks.0", "items")).toBe("tracks.0.items");
  });

  test("throws a single-issue EditorJsonParseError", () => {
    expect(captureParseIssues(() => throwEditorParseIssue("a.b", "Broken."))).toEqual([
      { path: "a.b", message: "Broken." },
    ]);
  });

  test("returns accepted values unchanged", () => {
    const record = { a: 1 };
    const array = [1, "x"];
    expect(requireEditorRecord(record, "")).toBe(record);
    expect(requireEditorArray(array, "")).toBe(array);
    expect(requireEditorString("", "")).toBe("");
    expect(requireEditorString(" ", "", { nonEmpty: true })).toBe(" ");
    expect(requireEditorFiniteNumber(-0.5, "")).toBe(-0.5);
    expect(requireEditorBoolean(false, "")).toBe(false);
    expect(requireEditorStringArray(["a", ""], "")).toEqual(["a", ""]);
  });

  test("reports default messages at the given path", () => {
    expect(captureParseIssues(() => requireEditorRecord([], "doc"))).toEqual([
      { path: "doc", message: "Expected object." },
    ]);
    expect(captureParseIssues(() => requireEditorRecord(null, "doc"))).toEqual([
      { path: "doc", message: "Expected object." },
    ]);
    expect(captureParseIssues(() => requireEditorArray({}, "doc.items"))).toEqual([
      { path: "doc.items", message: "Expected array." },
    ]);
    expect(captureParseIssues(() => requireEditorString(1, "doc.id"))).toEqual([
      { path: "doc.id", message: "Expected string." },
    ]);
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, "1"]) {
      expect(captureParseIssues(() => requireEditorFiniteNumber(value, "doc.x"))).toEqual([
        { path: "doc.x", message: "Expected finite number." },
      ]);
    }
    expect(captureParseIssues(() => requireEditorBoolean("true", "doc.on"))).toEqual([
      { path: "doc.on", message: "Expected boolean." },
    ]);
    expect(captureParseIssues(() => requireEditorStringArray(["a", 1], "doc.ids"))).toEqual([
      { path: "doc.ids", message: "Expected string array." },
    ]);
  });

  test("applies the non-empty string policy", () => {
    expect(captureParseIssues(() => requireEditorString("", "id", { nonEmpty: true }))).toEqual([
      { path: "id", message: "Expected non-empty string." },
    ]);
    expect(
      captureParseIssues(() => requireEditorString("  ", "id", { nonEmpty: "trimmed" })),
    ).toEqual([{ path: "id", message: "Expected non-empty string." }]);
    expect(
      captureParseIssues(() =>
        requireEditorStringArray(["a", " "], "ids", { nonEmpty: "trimmed" }),
      ),
    ).toEqual([{ path: "ids", message: "Expected array of non-empty strings." }]);
    expect(requireEditorStringArray(["a", " "], "ids", { nonEmpty: true })).toEqual(["a", " "]);
  });

  test("lets a specialization keep its own message wording", () => {
    expect(
      captureParseIssues(() =>
        requireEditorString("", "nodeId", {
          message: "Node id must be a non-empty string.",
          nonEmpty: "trimmed",
        }),
      ),
    ).toEqual([{ path: "nodeId", message: "Node id must be a non-empty string." }]);
  });

  test("reads optional fields only when present", () => {
    expect(readOptionalEditorInput(undefined, "label", requireEditorString)).toBeUndefined();
    expect(readOptionalEditorInput("x", "label", requireEditorString)).toBe("x");
    expect(
      captureParseIssues(() => readOptionalEditorInput(null, "label", requireEditorString)),
    ).toEqual([{ path: "label", message: "Expected string." }]);
  });

  test("composes into a document adapter whose issues surface through readEditorDocument", () => {
    type Track = { id: string; label?: string; muted?: boolean; items: string[] };
    type Timeline = { durationMs: number; tracks: Track[] };

    const readTrack = (input: unknown, path: string): Track => {
      const track = requireEditorRecord(input, path);
      return {
        id: requireEditorString(track.id, joinEditorParsePath(path, "id"), { nonEmpty: true }),
        label: readOptionalEditorInput(
          track.label,
          joinEditorParsePath(path, "label"),
          requireEditorString,
        ),
        muted: readOptionalEditorInput(
          track.muted,
          joinEditorParsePath(path, "muted"),
          requireEditorBoolean,
        ),
        items: requireEditorStringArray(track.items, joinEditorParsePath(path, "items")),
      };
    };
    const timelineAdapter: EditorDocumentAdapter<Timeline> = {
      format: "@example/timeline/document",
      schemaVersion: 1,
      normalize: (document) => document,
      read(input, path = "") {
        const document = requireEditorRecord(input, path);
        const tracksPath = joinEditorParsePath(path, "tracks");
        return {
          durationMs: requireEditorFiniteNumber(
            document.durationMs,
            joinEditorParsePath(path, "durationMs"),
          ),
          tracks: requireEditorArray(document.tracks, tracksPath).map((track, index) =>
            readTrack(track, joinEditorParsePath(tracksPath, index)),
          ),
        };
      },
    };

    expect(
      readEditorDocument(
        {
          format: "@example/timeline/document",
          schemaVersion: 1,
          document: { durationMs: 10, tracks: [{ id: "t1", items: ["a"] }] },
        },
        timelineAdapter,
      ),
    ).toEqual({
      durationMs: 10,
      tracks: [{ id: "t1", items: ["a"], label: undefined, muted: undefined }],
    });

    expect(
      captureParseIssues(() =>
        readEditorDocument(
          {
            durationMs: 10,
            tracks: [
              { id: "t1", items: [] },
              { id: "", items: [] },
            ],
          },
          timelineAdapter,
        ),
      ),
    ).toEqual([{ path: "tracks.1.id", message: "Expected non-empty string." }]);

    expect(
      captureParseIssues(() =>
        readEditorDocument(
          { durationMs: 10, tracks: [{ id: "t1", items: [1] }] },
          timelineAdapter,
          {
            path: "payload",
          },
        ),
      ),
    ).toEqual([{ path: "payload.tracks.0.items", message: "Expected string array." }]);
  });
});
