// Lists to put in order, in an app without Tailwind, for use-drag-order.spec.ts.
import {
  Button,
  type DragOrderGroup,
  type DragOrderMove,
  type DragOrderOptions,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  useDragOrder,
} from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** The moves, such as "a one:0>two:1". */
    moves: string[];
  }
}
window.moves = [];

const apply = (groups: readonly DragOrderGroup[], { item, to }: DragOrderMove) =>
  groups.map((group) => {
    const items = group.items.filter((id) => id !== item);
    if (group.id === to.group) items.splice(to.index, 0, item);
    return { ...group, items };
  });

interface ListsProps extends Partial<DragOrderOptions> {
  start: DragOrderGroup[];
  list: CSSProperties;
  item: CSSProperties;
}

function Lists({ start, list, item, ...options }: ListsProps) {
  const [groups, setGroups] = useState<readonly DragOrderGroup[]>(start);
  const { groupProps, itemProps, handleProps, moves, region } = useDragOrder({
    groups,
    itemLabel: (id) => id,
    onMove: (move) => {
      const { from, to } = move;
      window.moves.push(`${move.item} ${from.group}:${from.index}>${to.group}:${to.index}`);
      setGroups((now) => apply(now, move));
    },
    ...options,
  });
  return (
    <div style={{ display: "flex", gap: 20, marginBottom: 20 }}>
      {groups.map(({ id: group, items }) => (
        <ul
          key={group}
          {...groupProps(group)}
          data-testid={group}
          style={{ margin: 0, padding: 0, listStyle: "none", ...list }}
        >
          {items.map((id) => {
            const { style, ...props } = itemProps(id);
            return (
              <li key={id} {...props} data-testid={id} style={{ ...style, ...item }}>
                <Menu>
                  <MenuTrigger
                    render={<Button variant="ghost" size="icon-sm" />}
                    {...handleProps(id)}
                  >
                    =
                  </MenuTrigger>
                  <MenuContent>
                    {moves(id).map(({ key, label, run }) => (
                      <MenuItem key={key} onClick={run}>
                        {label}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
                <input aria-label={`Note on ${id}`} style={{ width: 60 }} />
              </li>
            );
          })}
        </ul>
      ))}
      {region}
    </div>
  );
}

const named = (letter: string, length: number) =>
  Array.from({ length }, (_, index) => `${letter}${index}`);

function Page() {
  const row = { height: 40, boxSizing: "border-box", border: "1px solid", background: "Canvas" };
  return (
    <main style={{ padding: 20 }}>
      <Lists
        start={[
          { id: "one", label: "One", items: named("a", 4) },
          { id: "two", label: "Two", items: named("b", 2) },
          { id: "closed", label: "Closed", items: named("c", 1), accepts: () => false },
        ]}
        list={{ width: 160, display: "grid", gap: 10, alignContent: "start", minHeight: 200 }}
        item={row as CSSProperties}
      />
      {/* Columns that scroll, and so cut off what leaves them. */}
      <Lists
        start={[
          { id: "left", label: "Left", items: named("l", 12) },
          { id: "right", label: "Right", items: named("r", 3) },
        ]}
        list={{ width: 160, height: 200, overflowY: "auto" }}
        item={{ ...row, marginBottom: 10, padding: 3, color: "rgb(10, 80, 10)" } as CSSProperties}
      />
      <Lists
        start={[{ id: "tiles", items: named("t", 6) }]}
        orientation="grid"
        grab="item"
        list={{ width: 340, display: "grid", gridTemplateColumns: "repeat(3, 100px)", gap: 20 }}
        item={{ ...row, height: 80 } as CSSProperties}
      />
      <div style={{ height: 1500 }} />
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
