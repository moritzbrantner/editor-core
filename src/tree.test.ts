import { describe, expect, test } from "vitest";
import {
  collapseEditorTreeNode,
  createEditorTreeState,
  expandEditorTreeNode,
  expandEditorTreeAncestors,
  getEditorTreeNodePath,
  projectEditorTree,
  selectAndRevealEditorTreeNode,
  selectEditorTreeNode,
  toggleEditorTreeNode,
  windowEditorTreeItems,
  type EditorTreeAdapter,
  type EditorTreeNode,
} from "./tree.js";

type Document = {
  title: string;
};

const adapter: EditorTreeAdapter<Document, { source: string }> = {
  getRoot(document) {
    return {
      children: [
        {
          children: [
            {
              id: "document.fields.title",
              kind: "field",
              label: "Title",
              metadata: { source: "title" },
              path: ["title"],
            },
          ],
          expandedByDefault: true,
          id: "document.fields",
          kind: "group",
          label: "Fields",
        },
        {
          children: [
            {
              id: "document.hidden.value",
              kind: "field",
              label: document.title,
              selectable: false,
            },
          ],
          id: "document.hidden",
          kind: "group",
          label: "Hidden",
        },
      ],
      expandedByDefault: true,
      id: "document",
      kind: "document",
      label: document.title,
      metadata: { source: "root" },
    };
  },
};

describe("editor tree", () => {
  test("projects nested trees into visible items and honors default expansion", () => {
    const projection = projectEditorTree({ title: "Draft" }, adapter);

    expect(projection.items.map((item) => item.node.id)).toEqual([
      "document",
      "document.fields",
      "document.fields.title",
      "document.hidden",
    ]);
    expect(projection.items.map((item) => item.depth)).toEqual([0, 1, 2, 1]);
    expect(projection.items.find((item) => item.node.id === "document")?.expanded).toBe(true);
    expect(projection.items.find((item) => item.node.id === "document.hidden")?.expanded).toBe(
      false,
    );
  });

  test("uses explicit expansion state for visible items", () => {
    const state = createEditorTreeState({ expandedIds: ["document", "document.hidden"] });
    const projection = projectEditorTree({ title: "Draft" }, adapter, { state });

    expect(projection.items.map((item) => item.node.id)).toEqual([
      "document",
      "document.fields",
      "document.hidden",
      "document.hidden.value",
    ]);
    expect(projection.state).toEqual(state);
  });

  test("expands, collapses, toggles, selects, and deduplicates state immutably", () => {
    const state = createEditorTreeState({
      expandedIds: ["b", "a", "a"],
      selectedId: "a",
    });

    expect(state.expandedIds).toEqual(["a", "b"]);

    const expanded = expandEditorTreeNode(state, "c");
    expect(expanded).toEqual({ expandedIds: ["a", "b", "c"], selectedId: "a" });
    expect(state).toEqual({ expandedIds: ["a", "b"], selectedId: "a" });

    const collapsed = collapseEditorTreeNode(expanded, "b");
    expect(collapsed.expandedIds).toEqual(["a", "c"]);

    expect(toggleEditorTreeNode(collapsed, "c").expandedIds).toEqual(["a"]);
    expect(toggleEditorTreeNode(collapsed, "b").expandedIds).toEqual(["a", "b", "c"]);
    expect(selectEditorTreeNode(collapsed, null).selectedId).toBeNull();
  });

  test("does not mark non-selectable nodes as selected in projections", () => {
    const state = createEditorTreeState({
      expandedIds: ["document", "document.hidden"],
      selectedId: "document.hidden.value",
    });
    const projection = projectEditorTree({ title: "Draft" }, adapter, { state });

    expect(
      projection.items.find((item) => item.node.id === "document.hidden.value")?.selected,
    ).toBe(false);
  });

  test("throws on duplicate node ids", () => {
    const duplicateAdapter: EditorTreeAdapter<Document> = {
      getRoot() {
        return {
          children: [{ id: "document", label: "Duplicate" }],
          id: "document",
          label: "Document",
        };
      },
    };

    expect(() => projectEditorTree({ title: "Draft" }, duplicateAdapter)).toThrow(
      'Duplicate editor tree node id "document".',
    );
  });

  test("preserves adapter ids, paths, kinds, metadata, and parent maps", () => {
    const projection = projectEditorTree({ title: "Draft" }, adapter);
    const title = projection.nodesById.get("document.fields.title");

    expect(title).toMatchObject({
      id: "document.fields.title",
      kind: "field",
      label: "Title",
      metadata: { source: "title" },
      path: ["title"],
    });
    expect(projection.parentIdsById.get("document.fields.title")).toBe("document.fields");
  });

  test("returns node paths and reveals selected descendants", () => {
    const collapsedState = createEditorTreeState();
    const projection = projectEditorTree({ title: "Draft" }, adapter, { state: collapsedState });

    expect(getEditorTreeNodePath(projection, "document.fields.title")).toEqual([
      "document",
      "document.fields",
      "document.fields.title",
    ]);
    expect(getEditorTreeNodePath(projection, "missing")).toEqual([]);

    expect(expandEditorTreeAncestors(collapsedState, projection, "document.fields.title")).toEqual({
      expandedIds: ["document", "document.fields"],
      selectedId: null,
    });
    expect(
      selectAndRevealEditorTreeNode(collapsedState, projection, "document.fields.title"),
    ).toEqual({
      expandedIds: ["document", "document.fields"],
      selectedId: "document.fields.title",
    });
  });

  test("windows visible items for virtualized trees", () => {
    const projection = projectEditorTree({ title: "Draft" }, adapter);

    expect(windowEditorTreeItems(projection.items, { count: 2, start: 1 })).toMatchObject({
      end: 3,
      start: 1,
      total: 4,
    });
    expect(
      windowEditorTreeItems(projection.items, { count: 2, start: 1 }).items.map(
        (item) => item.node.id,
      ),
    ).toEqual(["document.fields", "document.fields.title"]);
  });
});

describe("tree traversal contracts", () => {
  const identity: EditorTreeAdapter<EditorTreeNode> = { getRoot: (root) => root };

  test("indexes and reveals a deeply nested selection without recursive calls", () => {
    const depth = 20_000;
    let root: EditorTreeNode = { id: String(depth), label: "leaf" };
    for (let i = depth - 1; i >= 0; i--) {
      root = { id: String(i), label: "group", children: [root] };
    }
    const collapsed = projectEditorTree(root, identity);
    expect(collapsed.items).toHaveLength(1);
    expect(collapsed.nodesById.size).toBe(depth + 1);
    const state = selectAndRevealEditorTreeNode(collapsed.state, collapsed, String(depth));
    const revealed = projectEditorTree(root, identity, { state });
    expect(revealed.items).toHaveLength(depth + 1);
    expect(revealed.items.at(-1)).toMatchObject({ depth, selected: true });
    expect(getEditorTreeNodePath(revealed, String(depth))).toEqual(
      Array.from({ length: depth + 1 }, (_, index) => String(index)),
    );
  });

  test("matches recursive preorder for every expansion subset including hidden groups", () => {
    const root: EditorTreeNode = {
      id: "root",
      label: "root",
      children: ["a", "b", "c"].map((id) => ({
        id,
        label: id,
        children: [{ id: id + "-leaf", label: "leaf" }],
      })),
    };
    const groups = ["root", "a", "b", "c"];
    for (let mask = 0; mask < 16; mask++) {
      const expandedIds = groups.filter((_, i) => (mask & (1 << i)) !== 0);
      const visible = (node: EditorTreeNode): string[] => [
        node.id,
        ...(expandedIds.includes(node.id) ? (node.children ?? []).flatMap(visible) : []),
      ];
      const result = projectEditorTree(root, identity, {
        state: createEditorTreeState({ expandedIds }),
      });
      expect(result.items.map((item) => item.node.id)).toEqual(visible(root));
      expect([...result.nodesById.keys()]).toEqual([
        "root",
        "a",
        "a-leaf",
        "b",
        "b-leaf",
        "c",
        "c-leaf",
      ]);
    }
  });
});
