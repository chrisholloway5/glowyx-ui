// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useDashboardState } from "glowyx-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { DashboardFilterBar, type DashboardFilterBarProps } from "./dashboard-filter-bar";
import * as data from "./dashboard-filter-bar-data";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

testSectionContract(DashboardFilterBar, {
  looks: [{ sticky: false }, { pending: true }, { matches: 0 }],
  optional: { pinned: [], views: [], matches: undefined, children: undefined },
  data,
  // The chips come after the page.
  changing: "[data-slot=dashboard-filter-bar-chips]",
  later: [
    "Country",
    "Germany",
    "Italy",
    "France",
    "Channel",
    "In the shop",
    "On the web",
    "Order total",
  ],
});

function App({
  initial,
  store = "memory",
  ...props
}: DashboardFilterBarProps & { initial?: string; store?: "address" | "memory" }) {
  const state = useDashboardState({
    fields: data.fields,
    store,
    initial,
    locale: "en-US",
  });
  return (
    <>
      <DashboardFilterBar {...props} state={state} />
      <output>{state.query}</output>
    </>
  );
}

const query = () => screen.getByText((_, element) => element?.tagName === "OUTPUT").textContent;
const summary = () => document.querySelector("[data-slot=dashboard-filter-bar-summary]");
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
const chips = () => screen.findByRole("group", { name: "Filters" });

describe("the sentence and the figures", () => {
  it("says what is chosen and counts what is left", () => {
    render(<App initial="?country=de" />);
    expect(summary()?.textContent).toBe("Last 30 days, Germany · 3 results");
    expect(screen.getByText("Orders").nextElementSibling?.textContent).toBe("3");
    expect(screen.getByText("Revenue").nextElementSibling?.textContent).toBe("€366");
    expect(screen.getByText("Not filtered by Country.")).toBeTruthy();
  });

  it("counts the orders of the period, and those of what it is compared with", () => {
    render(<App initial="?period=last-7-days" />);
    expect(summary()?.textContent).toBe("Last 7 days · 4 results");
    cleanup();
    render(<App initial="?compare=previous-period" />);
    expect(screen.getByText("Orders").nextElementSibling?.textContent).toBe("7");
    expect(screen.getByText("4 before")).toBeTruthy();
    expect(screen.getByText("€349 before")).toBeTruthy();
  });

  it("says one result as one, and leaves out what it cannot count", () => {
    render(<App matches={1} />);
    expect(summary()?.textContent).toBe("Last 30 days · 1 result");
    cleanup();
    render(
      <App>
        <p>Mine</p>
      </App>,
    );
    expect(summary()?.textContent).toBe("Last 30 days");
    expect(screen.queryByText("Orders")).toBeNull();
  });

  it("says that nothing matches, and that figures are old", () => {
    const { rerender } = render(<App matches={0} />);
    expect(screen.getByText(/Nothing matches/)).toBeTruthy();
    expect(screen.queryByText("Orders")).toBeNull();
    rerender(<App pending matches={0} />);
    // The number and "Nothing matches" are those of the filters before.
    expect(summary()?.textContent).toBe("Last 30 days · Updating…");
    expect(screen.queryByText(/Nothing matches/)).toBeNull();
    const page = document.querySelector("[data-slot=dashboard-filter-bar-page]");
    expect(page?.hasAttribute("data-pending")).toBe(true);
    expect(page?.getAttribute("aria-busy")).toBe("true");
  });

  it("names what a link or a view said that is gone, aloud too", () => {
    vi.useFakeTimers();
    render(<App initial="?country=es" />);
    expect(screen.getByText("Left out, as it no longer exists: Country: es.")).toBeTruthy();
    cleanup();
    render(<App views={[{ id: "old", label: "Old", query: "?country=pt" }]} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "old" } });
    act(() => vi.advanceTimersByTime(600));
    expect(said()).toContain("Left out, as it no longer exists: Country: pt.");
  });

  it("says a change once, when its number is there", () => {
    vi.useFakeTimers();
    const { rerender } = render(<App matches={7} />);
    act(() => vi.advanceTimersByTime(600));
    expect(said()).toBe("");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "web" } });
    rerender(<App matches={7} pending />);
    act(() => vi.advanceTimersByTime(3000));
    expect(said()).toBe("");
    rerender(<App matches={2} />);
    act(() => vi.advanceTimersByTime(600));
    expect(said()).toBe("Last 30 days, On the web. 2 results");
  });
});

describe("the chips", () => {
  it("come after the page, and take a filter away", async () => {
    render(<App initial="?country=de&channel=web" />);
    expect(screen.getByRole("button", { name: "Filter" }).getAttribute("aria-disabled")).toBe(
      "true",
    );
    const bar = await chips();
    await act(async () => {
      fireEvent.click(within(bar).getByRole("button", { name: "Remove filter: Country" }));
    });
    expect(query()).toBe("?channel=web");
    expect(document.activeElement?.closest("[data-slot=filter-bar]")).toBeTruthy();
  });

  it("goes back to normal, and the button stays in reach", () => {
    render(<App initial="?country=de" />);
    const back = screen.getByRole("button", { name: "Back to normal" });
    act(() => back.focus());
    fireEvent.click(back);
    expect(query()).toBe("");
    expect(back.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(back);
  });
});

describe("the period", () => {
  it("brings the date picker with the first press", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Period: Last 30 days" }));
    const dialog = await screen.findByRole("dialog", {}, { timeout: 20_000 });
    fireEvent.click(within(dialog).getByRole("radio", { name: "Last 7 days" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Apply" }));
    expect(query()).toBe("?period=last-7-days");
  });
});

describe("saved views", () => {
  const select = () => screen.getByRole<HTMLSelectElement>("combobox", { name: "Saved view" });

  it("apply a query, and know it again", () => {
    render(<App />);
    fireEvent.change(select(), { target: { value: "web" } });
    expect(query()).toBe("?channel=web");
    expect(select().value).toBe("web");
    expect(screen.queryByText("Changed")).toBeNull();
    fireEvent.change(select(), { target: { value: "" } });
    expect(query()).toBe("");
  });

  it("show a view that the address already has", () => {
    render(<App initial="?total=>100" />);
    expect(select().value).toBe("large");
  });

  /** Changes the chosen view by a condition of its own. */
  const change = async () => {
    const bar = await chips();
    fireEvent.click(within(bar).getByRole("button", { name: "Remove filter: Channel" }));
  };
  const both = [
    { id: "web", label: "Web orders", query: "?country=de&channel=web" },
    { id: "large", label: "Large orders", query: "?total=>100" },
  ];

  it("mark a changed one, update it, and keep the focus", async () => {
    const onSaveView = vi.fn(async () => {});
    const { rerender } = render(<App views={both} onSaveView={onSaveView} />);
    fireEvent.change(select(), { target: { value: "web" } });
    await change();
    expect(screen.getByText("Changed")).toBeTruthy();
    const update = screen.getByRole("button", { name: "Update view" });
    act(() => update.focus());
    await act(async () => {
      fireEvent.click(update);
    });
    // Two may have one name: the view itself goes along.
    expect(onSaveView).toHaveBeenCalledExactlyOnceWith("Web orders", "?country=de", both[0]);
    rerender(
      <App views={[{ ...both[0], query: "?country=de" } as never]} onSaveView={onSaveView} />,
    );
    expect(screen.queryByText("Changed")).toBeNull();
    expect(document.activeElement).toBe(select());
  });

  it("undo what was changed, and keep the focus", async () => {
    render(<App views={both} />);
    fireEvent.change(select(), { target: { value: "web" } });
    await change();
    const undo = screen.getByRole("button", { name: "Undo changes" });
    act(() => undo.focus());
    fireEvent.click(undo);
    expect(query()).toBe("?country=de&channel=web");
    expect(screen.queryByText("Changed")).toBeNull();
    expect(document.activeElement).toBe(select());
  });

  it("are left with Back to normal, and with what was there before", async () => {
    render(<App onSaveView={() => {}} />);
    fireEvent.change(select(), { target: { value: "web" } });
    fireEvent.click(screen.getByRole("button", { name: "Back to normal" }));
    expect(select().value).toBe("");
    expect(screen.queryByRole("button", { name: "Update view" })).toBeNull();
  });

  it("follow the Back button of the browser", async () => {
    history.replaceState(null, "", "/sales?country=it");
    render(<App store="address" onSaveView={() => {}} />);
    fireEvent.change(select(), { target: { value: "web" } });
    expect(location.search).toBe("?channel=web");
    expect(select().value).toBe("web");
    await act(async () => {
      history.replaceState(null, "", "/sales?country=it");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(select().value).toBe("");
    expect(screen.queryByText("Changed")).toBeNull();
    history.replaceState(null, "", "/");
  });

  it("save as new under a typed name, and say a refusal", async () => {
    const onSaveView = vi.fn(async (_: string, __: string) => {});
    render(<App initial="?country=it" onSaveView={onSaveView} />);
    fireEvent.click(screen.getByRole("button", { name: "Save as new" }));
    const field = screen.getByRole("textbox", { name: "Name of the view" });
    expect(document.activeElement).toBe(field);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(onSaveView).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: " Italy " } });
    onSaveView.mockRejectedValueOnce(new Error("no"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(screen.getByRole("alert").textContent).toBe("The view could not be saved.");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(onSaveView).toHaveBeenLastCalledWith("Italy", "?country=it", undefined);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement).toBe(select());
  });

  const name = (value: string) => {
    fireEvent.click(screen.getByRole("button", { name: "Save as new" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value } });
  };
  const save = () =>
    act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });

  it("don't write over one another by their name", async () => {
    const onSaveView = vi.fn();
    render(<App initial="?country=it" onSaveView={onSaveView} />);
    name(" web ORDERS");
    await save();
    expect(onSaveView).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("There is a view with this name already.");
    const field = screen.getByRole("textbox");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "Web orders 2" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("say why one wasn't saved, whatever way the app says it", async () => {
    const onSaveView = vi.fn((): unknown => ({ ok: false, message: "You can't save here." }));
    render(<App initial="?country=it" onSaveView={onSaveView} />);
    name("Mine");
    await save();
    expect(screen.getByRole("alert").textContent).toBe("You can't save here.");
    onSaveView.mockImplementation(() => {
      throw new Error("boom");
    });
    await save();
    expect(screen.getByRole("alert").textContent).toBe("The view could not be saved.");
    // It goes with the form.
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("give up after half a minute, and take nothing from a late answer", async () => {
    vi.useFakeTimers();
    const answers: (() => void)[] = [];
    const onSaveView = vi.fn(() => new Promise<void>((resolve) => answers.push(resolve)));
    render(<App initial="?country=it" onSaveView={onSaveView} />);
    name("First");
    await save();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    name("Second");
    await act(async () => answers[0]?.());
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("Second");
    await save();
    expect(onSaveView).toHaveBeenCalledTimes(2);
    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(screen.getByRole("alert").textContent).toBe(
      "No answer yet. Nobody knows whether the view was saved.",
    );
  });

  it("don't leave the name with an Escape that ends a composed word", () => {
    render(<App initial="?country=it" onSaveView={() => {}} />);
    name("い");
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape", isComposing: true });
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("gives the focus back when the name is left", () => {
    render(<App initial="?country=it" onSaveView={() => {}} />);
    for (const leave of [
      () => fireEvent.click(screen.getByRole("button", { name: "Cancel" })),
      () => fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" }),
    ]) {
      fireEvent.click(screen.getByRole("button", { name: "Save as new" }));
      leave();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save as new" }));
    }
  });

  it("are left out where there are none and none can be saved", () => {
    render(<App views={[]} />);
    expect(screen.queryByRole("combobox", { name: "Saved view" })).toBeNull();
  });
});

describe("the sheet of a phone", () => {
  it("applies all together, and only on Apply", async () => {
    render(<App initial="?country=de" />);
    const opener = screen.getByRole("button", { name: "Filters, 1 chosen" });
    fireEvent.click(opener);
    const sheet = await screen.findByRole("dialog", {}, { timeout: 20_000 });
    fireEvent.click(await within(sheet).findByRole("button", { name: /^Remove filter: Country/ }));
    expect(query()).toBe("?country=de");
    fireEvent.click(within(sheet).getByRole("button", { name: "Apply" }));
    expect(query()).toBe("");
  });
});

it("lends none of the sample's views to a page with fields of its own", () => {
  render(<DashboardFilterBar fields={[{ id: "team", label: "Team", kind: "text" }]} />);
  expect(screen.queryByRole("combobox", { name: "Saved view" })).toBeNull();
});

it("takes the words of the app", () => {
  render(<DashboardFilterBar labels={{ ...data.labels, normal: "Alles zurück" }} />);
  expect(screen.getByRole("button", { name: "Alles zurück" })).toBeTruthy();
});
