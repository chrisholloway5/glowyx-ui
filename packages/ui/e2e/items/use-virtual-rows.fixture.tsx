import { useVirtualRows, type VirtualRow, type VirtualRowsOptions } from "glowyx-ui";
import { type ReactNode, StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** Which of the scenes to show. Set before the script runs. */
    scene: string;
    /** What a spec does to the list from outside. */
    list: {
      set: (change: Partial<Scene>) => void;
      go: ReturnType<typeof useVirtualRows>["scrollToIndex"];
      renders: number;
      atEnd: boolean;
      /** Opens and closes the scene that is in something like a dialog. */
      show?: (open: boolean) => void;
    };
  }
}

interface Scene extends Pick<VirtualRowsOptions, "anchor" | "keep" | "overscan"> {
  /** The rows, by number. */
  ids: number[];
  estimate: number;
  /** Every row this tall, or each its own height from 20 to 180 px. */
  tall?: number;
  /** One row that is taller than it was. */
  grown?: { id: number; by: number };
  page?: boolean;
  /** Something above the rows, in the same scroller. */
  above?: number;
  table?: boolean;
  /** In something that opens later, without a render of the list, and grows from half its size. */
  dialog?: boolean;
  /** The box's own height. Default 400px. */
  box?: string;
}

let show: ((open: boolean) => void) | undefined;

function Dialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  show = setOpen;
  return (
    <div>
      <style>{"@keyframes grow { from { transform: scale(0.5) } }"}</style>
      {open ? <div style={{ animation: "grow 0.3s", marginTop: 7 }}>{children}</div> : null}
    </div>
  );
}

const heightOf = (id: number) => 20 + ((Math.abs(id) * 7919) % 161);

function List(first: Scene) {
  const [scene, setScene] = useState(first);
  const { ids, estimate, tall, grown, page, above, table, dialog, box = "400px", ...rest } = scene;
  const scroller = useRef<HTMLDivElement>(null);
  const { items, before, after, scrollToIndex, atEnd } = useVirtualRows({
    ...rest,
    count: ids.length,
    getKey: (index) => ids[index] ?? "none",
    estimate,
    scroller: page ? "page" : scroller,
  });
  const renders = useRef(0);
  useEffect(() => {
    renders.current += 1;
    window.list = {
      set: (change) => setScene((now) => ({ ...now, ...change })),
      go: scrollToIndex,
      renders: renders.current,
      atEnd,
      ...(show && { show }),
    };
  });
  const row = ({ index }: VirtualRow) => {
    const id = ids[index] ?? 0;
    const height = (tall ?? heightOf(id)) + (grown?.id === id ? grown.by : 0);
    return { "data-id": id, height, label: `Row ${id}` };
  };
  const space = (height: number) => (
    <tr>
      <td style={{ height, padding: 0 }} />
    </tr>
  );
  const list = (
    <div
      ref={scroller}
      data-testid="box"
      style={page ? {} : { height: box, overflowY: "auto", scrollBehavior: "smooth" }}
    >
      {above ? <div style={{ height: above }}>Above</div> : null}
      {table ? (
        <table style={{ borderCollapse: "collapse", width: 300 }}>
          <tbody>
            {space(before)}
            {items.map((item) => {
              const { height, label, ...data } = row(item);
              return (
                <tr key={item.key} ref={item.measure} {...data}>
                  <td style={{ height, padding: 0, borderBottom: "1px solid" }}>{label}</td>
                </tr>
              );
            })}
            {space(after)}
          </tbody>
        </table>
      ) : (
        <ul style={{ margin: 0, padding: 0, paddingTop: before, paddingBottom: after }}>
          {items.map((item) => {
            const { height, label, ...data } = row(item);
            return (
              <li
                key={item.key}
                ref={item.measure}
                {...data}
                style={{ height, marginTop: item.gap, listStyle: "none" }}
              >
                <button type="button">{label}</button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
  return dialog ? <Dialog>{list}</Dialog> : list;
}

const upTo = (length: number, from = 0) => Array.from({ length }, (_, index) => index + from);

const scenes: Record<string, Scene> = {
  even: { ids: upTo(10_000), estimate: 40, tall: 40 },
  uneven: { ids: upTo(10_000), estimate: 60 },
  table: { ids: upTo(10_000), estimate: 60, table: true },
  page: { ids: upTo(10_000), estimate: 60, page: true, above: 300 },
  end: { ids: upTo(300), estimate: 60, anchor: "end" },
  dialog: { ids: upTo(3000), estimate: 60, anchor: "end", dialog: true },
  short: { ids: upTo(3), estimate: 40, tall: 40, anchor: "end" },
  // 80 million px, more than any browser can scroll.
  huge: { ids: upTo(1_000_000), estimate: 80, tall: 80 },
  // A box that somebody forgot to give a height.
  open: { ids: upTo(10_000), estimate: 400, tall: 20, box: "auto" },
};

const root = document.getElementById("root");
const scene = scenes[window.scene];
if (root && scene) {
  createRoot(root).render(
    <StrictMode>
      <List {...scene} />
    </StrictMode>,
  );
}
