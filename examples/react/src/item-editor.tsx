import * as React from "react";
import {
  applyEditorOperation,
  createEditorEntityDocument,
  createEditorEntityIndexes,
  createEditorEntitySelection,
  createEditorOperationRuntime,
  createEditorOperationRuntimeCommands,
  snapEditorValue,
  type EditorSelection,
} from "@moenarch/editor-core";
import { useEditorHotkeys } from "@moenarch/editor-core/react";
import { buttonClass, CommandButton, panelClass } from "./controls";

type Item = {
  id: string;
  label: string;
  order: number;
  parentId?: string | null;
  type: "group" | "item";
  x: number;
};

type ItemDocument = {
  items: Record<string, Item>;
  rootIds: readonly string[];
};

const initialDocument: ItemDocument = {
  items: {
    group: { id: "group", label: "Group", order: 0, type: "group", x: 0 },
    itemA: { id: "itemA", label: "Item A", order: 1, parentId: "group", type: "item", x: 0 },
    itemB: { id: "itemB", label: "Item B", order: 2, parentId: "group", type: "item", x: 80 },
  },
  rootIds: ["group"],
};

const trackLength = 320;
const itemLength = 80;
const snapGuides = [40, 80].map((value) => ({ id: `guide-${value}`, value }));

export function ItemEditor({ active }: { active: boolean }) {
  const scopeRef = React.useRef<HTMLElement>(null);
  const [editor, setEditor] = React.useState(() =>
    createEditorOperationRuntime<ItemDocument, EditorSelection>({
      initialDocument,
      initialSelection: createEditorEntitySelection(["itemA"]),
    }),
  );

  const document = editor.runtime.document;
  const items = React.useMemo(() => {
    const entities = createEditorEntityDocument(Object.values(document.items), document.rootIds);
    return createEditorEntityIndexes(entities).childrenByParentId.get("group") ?? [];
  }, [document]);
  const commands = React.useMemo(
    () => createEditorOperationRuntimeCommands({ editor, setEditor }),
    [editor],
  );
  useEditorHotkeys({ commands, disabled: !active, scopeRef });

  const lastOperation = editor.operationHistory.undoStack.at(-1)?.label;
  const atEnd = document.items.itemA.x + itemLength >= trackLength;

  const moveItem = () => {
    setEditor((current) => {
      const { itemA } = current.runtime.document.items;
      const x = Math.min(
        snapEditorValue(itemA.x + 37, snapGuides, 5).value,
        trackLength - itemLength,
      );
      return applyEditorOperation(
        current,
        {
          apply: (value) => ({
            ...value,
            items: { ...value.items, itemA: { ...value.items.itemA, x } },
          }),
          id: "move-item",
          label: "Moved Item A",
          mergeKey: "move:itemA",
          selectionAfter: createEditorEntitySelection(["itemA"]),
        },
        { merge: true },
      );
    });
  };

  const swapItems = () => {
    setEditor((current) =>
      applyEditorOperation(current, {
        apply: (value) => ({
          ...value,
          items: {
            ...value.items,
            itemA: { ...value.items.itemA, order: value.items.itemB.order },
            itemB: { ...value.items.itemB, order: value.items.itemA.order },
          },
        }),
        id: "swap-items",
        label: "Swapped the items",
        selectionAfter: createEditorEntitySelection(["itemA"]),
      }),
    );
  };

  return (
    <section aria-label="Item editor" className={`${panelClass} grid gap-4 p-4`} ref={scopeRef}>
      <p className="m-0 max-w-[65ch] text-slate-700">
        The same undo and commands on a different kind of document: two items on a track. Move Item
        A a few times, then undo. Moves in a row count as one step.
      </p>

      <div className="flex flex-wrap gap-2">
        <button className={buttonClass} disabled={atEnd} onClick={moveItem} type="button">
          Move Item A right
        </button>
        <button className={buttonClass} onClick={swapItems} type="button">
          Swap items
        </button>
        {commands.map((command) => (
          <CommandButton command={command} key={command.id} />
        ))}
      </div>

      <ol aria-label="Track" className="m-0 grid list-none gap-2 rounded-md bg-slate-100 p-2">
        {items.map((item) => (
          <li key={item.id}>
            <div
              className={`rounded-md px-2 py-2 text-sm font-bold whitespace-nowrap text-white ${
                item.id === "itemA" ? "bg-blue-600" : "bg-slate-700"
              }`}
              style={{
                marginLeft: `${(item.x / trackLength) * 100}%`,
                width: `${(itemLength / trackLength) * 100}%`,
              }}
            >
              {item.label}
            </div>
          </li>
        ))}
      </ol>

      <p className="m-0 text-sm text-slate-600" role="status">
        Item A is at {document.items.itemA.x}. Last change:{" "}
        {lastOperation?.toLowerCase().replace("item a", "Item A") ?? "none"}.
      </p>
    </section>
  );
}
