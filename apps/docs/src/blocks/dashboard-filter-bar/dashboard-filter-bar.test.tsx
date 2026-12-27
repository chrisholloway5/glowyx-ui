// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { type UseDashboardStateOptions, useDashboardState } from "glowyx-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { DashboardFilterBar, type DashboardFilterBarProps } from "./dashboard-filter-bar";
import * as data from "./dashboard-filter-bar-data";

afterEach(cleanup);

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

const schema: UseDashboardStateOptions["schema"] = {
  country: {
    kind: "options",
    label: "Country",
    values: ["de", "it", "fr"],
    names: { de: "Germany", it: "Italy", fr: "France" },
  },
  channel: { kind: "options", label: "Channel", values: ["shop", "web"] },
  total: { kind: "number", label: "Order total" },
};

function App({ initial, ...props }: DashboardFilterBarProps & { initial?: string }) {
  const state = useDashboardState({ schema, store: "memory", initial, locale: "en-US" });
  return (
    <>
      <DashboardFilterBar {...props} state={state} />
      <output>{state.query}</output>
    </>
  );
}

const query = () => screen.getByText((_, element) => element?.tagName === "OUTPUT").textContent;
const summary = () => document.querySelector("[data-slot=dashboard-filter-bar-summary]");
const chips = () => screen.findByRole("group", { name: "Filters" });

describe("the sentence and the figures", () => {
  it("says what is chosen and counts what is left", () => {
    render(<App initial="?country=de" />);
    expect(summary()?.textContent).toBe("Last 30 days, Germany · 3 results");
    expect(screen.getByText("Orders").nextElementSibling?.textContent).toBe("3");
    expect(screen.getByText("Revenue").nextElementSibling?.textContent).toBe("€366");
    expect(screen.getByText("Not filtered by Country.")).toBeTruthy();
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
    rerender(<App pending />);
    expect(summary()?.textContent).toContain("Updating…");
    const page = document.querySelector("[data-slot=dashboard-filter-bar-page]");
    expect(page?.hasAttribute("data-pending")).toBe(true);
    expect(page?.getAttribute("aria-busy")).toBe("true");
  });

  it("names what a link said that is gone", () => {
    render(<App initial="?country=es" />);
    expect(screen.getByText(/things that are gone: Country: es\./)).toBeTruthy();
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

  it("mark a changed one, update it, and keep the focus", async () => {
    const onSaveView = vi.fn(async () => {});
    render(<App onSaveView={onSaveView} />);
    fireEvent.change(select(), { target: { value: "web" } });
    act(() => fireEvent.click(screen.getByRole("button", { name: "Back to normal" })));
    expect(screen.getByText("Changed")).toBeTruthy();
    const update = screen.getByRole("button", { name: "Update view" });
    act(() => update.focus());
    await act(async () => {
      fireEvent.click(update);
    });
    expect(onSaveView).toHaveBeenCalledExactlyOnceWith("Web orders", "");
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
    expect(onSaveView).toHaveBeenLastCalledWith("Italy", "?country=it");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement).toBe(select());
  });

  it("gives the focus back when the name is left", () => {
    vi.useFakeTimers();
    render(<App initial="?country=it" onSaveView={() => {}} />);
    for (const leave of [
      () => fireEvent.click(screen.getByRole("button", { name: "Cancel" })),
      () => fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" }),
    ]) {
      fireEvent.click(screen.getByRole("button", { name: "Save as new" }));
      leave();
      act(() => vi.runAllTimers());
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save as new" }));
    }
    vi.useRealTimers();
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

it("takes the words of the app", () => {
  render(<DashboardFilterBar labels={{ ...data.labels, normal: "Alles zurück" }} />);
  expect(screen.getByRole("button", { name: "Alles zurück" })).toBeTruthy();
});
