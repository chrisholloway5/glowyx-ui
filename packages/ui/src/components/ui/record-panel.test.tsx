import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import { useLeaveGuard } from "../../hooks/use-leave-guard.js";
import {
  type RecordPanelChangeDetails,
  type RecordPanelModel,
  type UseRecordPanelOptions,
  useRecordPanel,
} from "../../hooks/use-record-panel.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataTable } from "./data-table.js";
import {
  RecordPanel,
  RecordPanelBody,
  RecordPanelFooter,
  RecordPanelHeader,
  type RecordPanelOwnProps,
} from "./record-panel.js";

interface Order {
  id: string;
  customer: string;
  open?: boolean;
  note?: string;
}
const names = ["Rue", "Ada", "Lin", "Tom", "Mei", "Kai", "Noa"];
const orders: Order[] = names.map((customer, i) => ({ id: `A-${i + 1}`, customer }));
const columns: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", rowHeader: true, filter: "text" },
  { id: "id", header: "Order" },
];

let table: DataTableModel<Order>;
let panel: RecordPanelModel<Order>;
interface Props {
  rows?: readonly Order[];
  options?: Partial<UseDataTableOptions<Order>>;
  using?: Partial<UseRecordPanelOptions<Order>> | undefined;
  own?: Partial<RecordPanelOwnProps<Order>>;
}
function Orders({ rows = orders, options, using, own }: Props) {
  table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: 3 },
    ...options,
  });
  panel = useRecordPanel({ table, ...using });
  return (
    <div className="flex">
      <DataTable table={table} label="Orders" features={[panel.feature]} />
      <RecordPanel panel={panel} title={({ customer }) => customer} mode="beside" {...own}>
        {(order) => (
          <>
            <RecordPanelBody>
              <p>Order {order.id}</p>
              {order.note && <p>{order.note}</p>}
              <input aria-label="Note" defaultValue="" />
            </RecordPanelBody>
            <RecordPanelFooter>
              <button type="button">Save</button>
            </RecordPanelFooter>
          </>
        )}
      </RecordPanel>
    </div>
  );
}

/** Its rows come when somebody presses "Answer". */
function Server({
  onPage,
  using,
}: {
  onPage?: (page: number) => void;
  using?: Partial<UseRecordPanelOptions<Order>> | undefined;
}) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState(orders.slice(0, 3));
  return (
    <>
      <Orders
        rows={rows}
        using={using}
        options={{
          mode: "server",
          rowCount: 7,
          state: { page },
          onStateChange: (next) => {
            setPage(next.page);
            onPage?.(next.page);
          },
        }}
      />
      <button type="button" onClick={() => setRows(orders.slice((page - 1) * 3, page * 3))}>
        Answer
      </button>
    </>
  );
}

/** Beside what holds links and the closing of the tab. */
function Guarded({ onAttempt, using }: { onAttempt: () => void } & Props) {
  useLeaveGuard(true, { allow: (to) => to.startsWith("/orders/"), onAttempt });
  return <Orders using={using} />;
}

function Own({ panelRef }: { panelRef: Ref<HTMLElement> }) {
  const table = useDataTable({ rows: orders, columns, getRowId: ({ id }) => id });
  const panel = useRecordPanel({ table, defaultValue: "A-1" });
  return (
    <>
      <DataTable table={table} label="Orders" features={[panel.feature]} />
      <RecordPanel
        ref={panelRef}
        id="order"
        className="w-60"
        panel={panel}
        mode="beside"
        headingLevel={3}
        title={({ customer }) => `Auftrag von ${customer}`}
        labels={{ position: (place, count) => `${place} von ${count}`, next: "Nächster" }}
        header={
          <RecordPanelHeader>
            <button type="button">Print</button>
          </RecordPanelHeader>
        }
      >
        {({ id }) => <RecordPanelBody>{id}</RecordPanelBody>}
      </RecordPanel>
    </>
  );
}

const stopClock = () => vi.useFakeTimers({ shouldAdvanceTime: true });

const region = (name: string) => screen.getByRole("region", { name });
const noPanel = () => expect(document.querySelector("[data-slot=record-panel]")).toBeNull();
const row = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const heading = (name: string) => screen.getByRole("heading", { name });

beforeEach(() => {
  history.replaceState(null, "", "/orders");
});
afterEach(() => {
  if (!vi.isFakeTimers()) return;
  // jsdom books its frames with the same clock, and would wait for a lost one for ever.
  cleanup();
  vi.runAllTimers();
  vi.useRealTimers();
});

describe("RecordPanel beside a table", () => {
  it("opens the row that is pressed, and gives the focus back to it", async () => {
    const onValueChange = vi.fn();
    render(<Orders using={{ onValueChange }} />);
    noPanel();
    await userEvent.click(screen.getByText("A-2"));
    expect(region("Ada")).toHaveTextContent("Order A-2");
    expect(heading("Ada")).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith(
      "A-2",
      expect.objectContaining({ reason: "row-press" }),
    );
    expect(screen.getByText("A-2").closest("tr")).toHaveAttribute("aria-current", "true");
    expect(document.querySelectorAll("tr[aria-current]")).toHaveLength(1);

    await userEvent.keyboard("{Escape}");
    noPanel();
    expect(row("Ada")).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: "escape-key" }),
    );
    expect(document.querySelector("tr[aria-current]")).toBeNull();
  });

  it("isn't a dialog: another row takes the place of the first", async () => {
    render(<Orders />);
    await press("Rue");
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "call");
    await press("Lin");
    expect(region("Lin")).toBeInTheDocument();
    // What was typed belonged to the one before.
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("");
    // Pressed once more, the open one gets the focus.
    act(() => row("Lin").focus());
    await press("Lin");
    expect(heading("Lin")).toHaveFocus();
  });

  it("goes on over the ends of the pages, and stops at those of the list", async () => {
    render(<Orders />);
    await press("Rue");
    const next = screen.getByRole("button", { name: "Next record" });
    const previous = screen.getByRole("button", { name: "Previous record" });
    expect(screen.getByText("1 of 7")).toBeInTheDocument();
    expect(previous).toHaveAttribute("aria-disabled", "true");
    for (const name of ["Ada", "Lin"]) {
      await userEvent.click(next);
      expect(region(name)).toBeInTheDocument();
      expect(next).toHaveFocus();
    }
    expect(table.state.page).toBe(1);
    await userEvent.click(next);
    expect(region("Tom")).toHaveTextContent("4 of 7");
    expect(table.state.page).toBe(2);
    expect(screen.getByText("A-4").closest("tr")).toHaveAttribute("aria-current", "true");
    for (let i = 0; i < 3; i++) await userEvent.click(next);
    expect(region("Noa")).toHaveTextContent("7 of 7");
    expect(next).toHaveAttribute("aria-disabled", "true");
    // Disabled, and still where the focus is.
    expect(next).toHaveFocus();
    await userEvent.click(next);
    expect(region("Noa")).toBeInTheDocument();
    act(() => panel.previous());
    expect(region("Kai")).toBeInTheDocument();
  });

  it("says the new title aloud, once", async () => {
    stopClock();
    render(<Orders />);
    await press("Rue");
    const said = () =>
      document.querySelector("[data-slot=record-panel] [data-slot=announcer]")?.textContent;
    act(() => void vi.advanceTimersByTime(1000));
    // The focus is on the title, which says it by itself.
    expect(said()).toBe("");
    await press("Next record");
    await press("Next record");
    act(() => void vi.advanceTimersByTime(600));
    expect(said()).toBe("Lin, 3 of 7");
  });

  it("stays when a filter takes the row away, says so, and goes on from there", async () => {
    render(<Orders />);
    await press("Ada");
    act(() => table.setSearch("i"));
    expect(region("Ada")).toHaveTextContent("This record isn't in the list as you see it now.");
    expect(region("Ada")).not.toHaveTextContent(/ of /);
    // Lin has taken the second place, now as the first of three.
    act(() => table.setSearch("n"));
    await press("Next record");
    expect(region("Noa")).toHaveTextContent("2 of 2");
    act(() => table.setSearch(""));
    expect(region("Noa")).not.toHaveTextContent("isn't in the list");
  });

  it("closes when the record is deleted, and the next row gets the focus", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Orders using={{ onValueChange }} />);
    await press("Ada");
    rerender(<Orders rows={orders.filter(({ id }) => id !== "A-2")} using={{ onValueChange }} />);
    noPanel();
    await waitFor(() => expect(row("Lin")).toHaveFocus());
    expect(onValueChange).toHaveBeenLastCalledWith(null, {
      reason: "record-deleted",
      event: undefined,
    });
  });

  it("stays while the rows are fetched again, but not when the only one is deleted", async () => {
    const { rerender } = render(<Orders />);
    await press("Ada");
    rerender(<Orders rows={[]} />);
    expect(region("Ada")).not.toHaveTextContent("isn't in the list");
    rerender(<Orders />);
    expect(region("Ada")).toHaveTextContent("2 of 7");
    rerender(<Orders rows={orders.slice(1, 2)} />);
    rerender(<Orders rows={[]} />);
    noPanel();
  });

  it("draws a row anew when it has changed", async () => {
    const { rerender } = render(<Orders />);
    await press("Ada");
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "call");
    rerender(
      <Orders
        rows={orders.map((each) => (each.id === "A-2" ? { ...each, note: "Paid" } : each))}
      />,
    );
    expect(region("Ada")).toHaveTextContent("Paid");
    // And what is being typed stays.
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("call");
  });

  it("takes Escape from its fields, but not from a list that is open", async () => {
    render(<Orders />);
    await press("Ada");
    const field = screen.getByRole("textbox", { name: "Note" });
    field.setAttribute("aria-haspopup", "listbox");
    field.setAttribute("aria-expanded", "true");
    await userEvent.type(field, "{Escape}");
    expect(region("Ada")).toBeInTheDocument();
    field.setAttribute("aria-expanded", "false");
    await userEvent.type(field, "{Escape}");
    noPanel();
  });

  it("takes Escape from an arrow at the end of the list, too", async () => {
    render(<Orders using={{ defaultValue: "A-1" }} />);
    const previous = screen.getByRole("button", { name: "Previous record" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    act(() => previous.focus());
    await userEvent.keyboard("{Escape}");
    // The first one takes its tooltip away.
    await userEvent.keyboard("{Escape}");
    noPanel();
  });

  it("leaves a focus alone that is elsewhere", async () => {
    render(
      <>
        <Orders />
        <button type="button">Elsewhere</button>
      </>,
    );
    await press("Ada");
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
    act(() => panel.close());
    noPanel();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("doesn't take the focus when the page comes up with a record", () => {
    render(<Orders using={{ defaultValue: "A-2" }} />);
    expect(region("Ada")).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  it("is controlled by its owner", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Orders using={{ value: null, onValueChange }} />);
    await press("Ada");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    noPanel();
    rerender(<Orders using={{ value: "A-3", onValueChange }} />);
    expect(region("Lin")).toBeInTheDocument();
  });

  it("says when there is no such record", () => {
    const { rerender } = render(<Orders rows={[]} using={{ defaultValue: "A-9" }} />);
    // The rows may still be on their way.
    expect(within(region("Record")).getByText("Loading")).toBeInTheDocument();
    rerender(<Orders using={{ defaultValue: "A-9" }} />);
    expect(region("Record")).toHaveTextContent("This record can't be found.");
  });

  it("has a name, a level and words of one's own, and passes on what it gets", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<Own panelRef={ref} />);
    expect(ref.current).toBe(region("Auftrag von Rue"));
    expect(ref.current).toHaveAttribute("id", "order");
    expect(ref.current).toHaveClass("w-60");
    expect(ref.current).not.toHaveClass("w-104");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Auftrag von Rue");
    expect(ref.current).toHaveTextContent("1 von 7");
    expect(screen.getByRole("button", { name: "Nächster" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("comes up from a server as it is", async () => {
    const page = <Orders using={{ defaultValue: "A-2" }} own={{ mode: "auto" }} />;
    const html = renderToString(page);
    expect(html.includes("A-2</p>")).toBe(true);
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = html;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(box, page));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    act(() => root.unmount());
    box.remove();
  });

  it("asks for a RecordPanel around its parts", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RecordPanelFooter />)).toThrow(
      "RecordPanelFooter must be inside RecordPanel.",
    );
    vi.restoreAllMocks();
  });
});

describe("changes that aren't saved", () => {
  it("stays where canLeave says no, whatever was pressed", async () => {
    const canLeave = vi.fn((_details: RecordPanelChangeDetails) => false);
    render(<Orders using={{ canLeave }} />);
    await press("Lin");
    expect(canLeave).not.toHaveBeenCalled();
    await press("Next record");
    // The page of the table hasn't been turned either.
    expect(table.state.page).toBe(1);
    await press("Rue");
    await press("Close");
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "{Escape}");
    expect(region("Lin")).toBeInTheDocument();
    expect(canLeave.mock.calls.map(([{ reason }]) => reason)).toEqual([
      "next-press",
      "row-press",
      "close-press",
      "escape-key",
    ]);
  });

  it("waits for an answer, and asks one question at a time", async () => {
    let answer: (may: boolean) => void = () => {};
    const canLeave = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    render(<Orders using={{ canLeave }} />);
    await press("Rue");
    await press("Ada");
    await press("Lin");
    expect(canLeave).toHaveBeenCalledTimes(1);
    await act(async () => answer(false));
    expect(region("Rue")).toBeInTheDocument();
    await press("Ada");
    await act(async () => answer(true));
    expect(region("Ada")).toBeInTheDocument();
  });

  it("keeps a deleted record while its changes are there", async () => {
    const { rerender } = render(<Orders using={{ canLeave: () => false }} />);
    await press("Ada");
    rerender(
      <Orders rows={orders.filter(({ id }) => id !== "A-2")} using={{ canLeave: () => false }} />,
    );
    expect(region("Ada")).toHaveTextContent("isn't in the list");
  });
});

describe("a record that is fetched", () => {
  function requests() {
    const waiting = new Map<string, (order: Order | null | Error) => void>();
    const signals = new Map<string, AbortSignal>();
    const load = vi.fn(
      (id: string, { signal }: { signal: AbortSignal }) =>
        new Promise<Order | null>((resolve, reject) => {
          signals.set(id, signal);
          waiting.set(id, (order) => (order instanceof Error ? reject(order) : resolve(order)));
        }),
    );
    const answer = (id: string, order: Order | null | Error) =>
      act(async () => waiting.get(id)?.(order));
    return { load, answer, signals };
  }
  const whole = (i: number): Order => ({ ...(orders[i] as Order), note: `Whole ${i + 1}` });
  const pass = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));

  it("has its title at once, and drops an answer that comes late", async () => {
    stopClock();
    const { load, answer, signals } = requests();
    render(<Orders using={{ load }} />);
    await press("Rue");
    await pass(0);
    expect(region("Rue")).toHaveTextContent("Loading");
    await answer("A-1", whole(0));
    expect(region("Rue")).toHaveTextContent("Whole 1");

    await pass(500);
    await press("Next record");
    await pass(0);
    // What was there stays, and can't be used.
    const content = region("Ada").querySelector("[data-slot=record-panel-content]");
    expect(content).toHaveTextContent("Whole 1");
    expect(content).toHaveAttribute("inert");
    expect(content).toHaveAttribute("aria-busy", "true");
    await pass(500);
    await press("Next record");
    await pass(0);
    expect(signals.get("A-2")?.aborted).toBe(true);
    await answer("A-3", whole(2));
    await answer("A-2", whole(1));
    expect(region("Lin")).toHaveTextContent("Whole 3");
    expect(region("Lin").querySelector("[inert]")).toBeNull();
  });

  it("fetches only the last one of several in a row", async () => {
    stopClock();
    const { load } = requests();
    render(<Orders using={{ load }} />);
    await press("Rue");
    await pass(300);
    act(() => panel.next());
    await pass(300);
    for (let i = 0; i < 4; i++) act(() => panel.next());
    await pass(300);
    expect(load.mock.calls.map(([id]) => id)).toEqual(["A-1", "A-2", "A-6"]);
  });

  it("begins with nothing when it was closed in between", async () => {
    const { load, answer } = requests();
    render(<Orders using={{ load }} />);
    await press("Rue");
    await waitFor(() => expect(load).toHaveBeenCalled());
    await answer("A-1", whole(0));
    await press("Close");
    await press("Lin");
    expect(region("Lin")).not.toHaveTextContent("Whole 1");
  });

  it("says what went wrong, and tries again", async () => {
    const { load, answer } = requests();
    render(<Orders using={{ load }} />);
    await press("Rue");
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await answer("A-1", new Error("offline"));
    expect(panel.error).toEqual(new Error("offline"));
    expect(region("Rue")).toHaveTextContent("This record couldn't be loaded.");
    await press("Try again");
    expect(heading("Rue")).toHaveFocus();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    await answer("A-1", whole(0));
    expect(region("Rue")).toHaveTextContent("Whole 1");
    expect(region("Rue")).not.toHaveTextContent("couldn't");

    // Fetched again, what is there stays and can be used meanwhile.
    act(() => panel.reload());
    await waitFor(() => expect(load).toHaveBeenCalledTimes(3));
    expect(region("Rue").querySelector("[inert]")).toBeNull();
    await answer("A-1", { ...whole(0), note: "Newer" });
    expect(region("Rue")).toHaveTextContent("Newer");
  });

  it("takes nothing for a record that doesn't exist", async () => {
    const { load, answer } = requests();
    render(<Orders using={{ load, defaultValue: "A-99" }} />);
    await waitFor(() => expect(load).toHaveBeenCalled());
    await answer("A-99", null);
    expect(region("Record")).toHaveTextContent("This record can't be found.");
  });
});

describe("the rows of a server", () => {
  it("turns the page, waits for its rows, and opens the first", async () => {
    const onPage = vi.fn();
    render(<Server onPage={onPage} />);
    await press("Lin");
    await press("Next record");
    expect(onPage).toHaveBeenCalledWith(2);
    // It is still the third one, and pressing again does nothing.
    expect(region("Lin")).toHaveTextContent("3 of 7");
    expect(region("Lin").querySelector("[data-stale]")).not.toBeNull();
    await press("Next record");
    expect(onPage).toHaveBeenCalledTimes(1);
    await press("Answer");
    expect(region("Tom")).toHaveTextContent("4 of 7");
    await press("Previous record");
    await press("Answer");
    expect(region("Lin")).toHaveTextContent("3 of 7");
  });

  it("forgets the page it was to turn to once somebody has gone elsewhere", async () => {
    const onValueChange = vi.fn();
    render(<Server using={{ onValueChange }} />);
    await press("Lin");
    await press("Next record");
    act(() => table.setPage(1));
    // The answer that comes is for the first page, and what is typed into the record stays there.
    await press("Answer");
    expect(region("Lin")).toHaveTextContent("3 of 7");
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "call");
    act(() => table.setPage(2));
    await press("Answer");
    expect(region("Lin")).toHaveTextContent("isn't in the list");
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("call");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("keeps a record whose row has gone, since it may be on another page", async () => {
    render(<Server />);
    await press("Ada");
    act(() => table.setPage(3));
    expect(region("Ada")).toHaveTextContent("2 of 7");
    await press("Answer");
    expect(region("Ada")).toHaveTextContent("isn't in the list");
    await press("Next record");
    expect(region("Noa")).toHaveTextContent("7 of 7");
  });
});

describe("a record with an address", () => {
  const href = (id: string | null) => (id === null ? "/orders" : `/orders/${id}`);
  const back = async () => {
    act(() => history.back());
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  };

  it("makes each row a link, keeps the address in step, and closes with Back", async () => {
    render(<Orders using={{ href }} />);
    const link = screen.getByRole("link", { name: "Ada" });
    expect(link).toHaveAttribute("href", "/orders/A-2");
    const { length } = history;
    await userEvent.click(link);
    expect(region("Ada")).toBeInTheDocument();
    expect(location.pathname).toBe("/orders/A-2");
    await press("Next record");
    expect(location.pathname).toBe("/orders/A-3");
    expect(history.length).toBe(length + 1);
    await back();
    noPanel();
    expect(location.pathname).toBe("/orders");
    act(() => history.forward());
    await waitFor(() => expect(region("Lin")).toBeInTheDocument());
    // Closed by hand it goes back, too, and leaves no entry behind.
    await press("Close");
    await waitFor(() => expect(location.pathname).toBe("/orders"));
    noPanel();
    expect(history.length).toBe(length + 1);
  });

  it("leaves a press with Ctrl to the browser", async () => {
    render(<Orders using={{ href }} />);
    const link = screen.getByRole("link", { name: "Ada" });
    let isLeft = false;
    window.addEventListener(
      "click",
      (event) => {
        isLeft = !event.defaultPrevented;
        event.preventDefault();
      },
      { once: true },
    );
    fireEvent.click(link, { ctrlKey: true });
    expect(isLeft).toBe(true);
    noPanel();
  });

  it("comes up with a shared address, and closes to the list", async () => {
    history.replaceState(null, "", "/orders/A-2");
    render(
      <StrictMode>
        <Orders using={{ href, defaultValue: "A-2" }} />
      </StrictMode>,
    );
    expect(location.pathname).toBe("/orders/A-2");
    await press("Close");
    expect(location.pathname).toBe("/orders");
    noPanel();
  });

  it("has its address again when canLeave keeps it after Back", async () => {
    render(<Orders using={{ href, canLeave: () => false }} />);
    await userEvent.click(screen.getByRole("link", { name: "Ada" }));
    await back();
    expect(region("Ada")).toBeInTheDocument();
    expect(location.pathname).toBe("/orders/A-2");
    await back();
    expect(region("Ada")).toBeInTheDocument();
  });

  it("asks once however often Back is pressed, and has its address again meanwhile", async () => {
    let answer: (may: boolean) => void = () => {};
    const canLeave = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    render(<Orders using={{ href, canLeave }} />);
    await userEvent.click(screen.getByRole("link", { name: "Ada" }));
    await back();
    expect(location.pathname).toBe("/orders/A-2");
    await back();
    expect(location.pathname).toBe("/orders/A-2");
    expect(canLeave).toHaveBeenCalledTimes(1);
    await act(async () => answer(false));
    expect(region("Ada")).toBeInTheDocument();
    expect(location.pathname).toBe("/orders/A-2");
    await back();
    await act(async () => answer(true));
    noPanel();
    await waitFor(() => expect(location.pathname).toBe("/orders"));
  });

  it("asks once about a row beside useLeaveGuard, which lets the records through", async () => {
    const canLeave = vi.fn(() => false);
    const onAttempt = vi.fn();
    render(<Guarded onAttempt={onAttempt} using={{ href, canLeave }} />);
    await userEvent.click(screen.getByRole("link", { name: "Ada" }));
    await userEvent.click(screen.getByRole("link", { name: "Lin" }));
    expect(region("Ada")).toBeInTheDocument();
    expect(canLeave).toHaveBeenCalledTimes(1);
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("stays open for a link to a place within it", async () => {
    render(<Orders using={{ href }} />);
    await userEvent.click(screen.getByRole("link", { name: "Ada" }));
    history.pushState(null, "", "/orders/A-2#lines");
    act(() => void window.dispatchEvent(new PopStateEvent("popstate", { state: null })));
    expect(region("Ada")).toBeInTheDocument();
  });
});

describe("RecordPanel over the table", () => {
  it("is a dialog, and gives the focus back to the row", async () => {
    render(<Orders own={{ mode: "over" }} />);
    await press("Ada");
    const dialog = await screen.findByRole("dialog", { name: "Ada" });
    await waitFor(() => expect(heading("Ada")).toHaveFocus());
    expect(dialog).toHaveTextContent("2 of 7");
    await userEvent.click(within(dialog).getByRole("button", { name: "Next record" }));
    expect(screen.getByRole("dialog", { name: "Lin" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(row("Lin")).toHaveFocus());
  });

  it("stays where canLeave says no", async () => {
    render(<Orders own={{ mode: "over" }} using={{ canLeave: () => false }} />);
    await press("Ada");
    await screen.findByRole("dialog", { name: "Ada" });
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Ada" })).toBeInTheDocument();
  });
});
