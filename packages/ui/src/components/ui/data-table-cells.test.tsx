import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  ActionsCell,
  BarCell,
  BooleanCell,
  CopyCell,
  DateCell,
  LinkCell,
  NumberCell,
  PersonCell,
  ProgressCell,
  StatusCell,
  TagsCell,
  TextCell,
  TrendCell,
} from "./data-table-cells.js";
import { MenuItem } from "./menu.js";

const text = (cell: ReactElement) => render(cell).container.textContent ?? "";

describe("a missing value", () => {
  it.each<[string, ReactElement]>([
    ["text", <TextCell key="a">{null}</TextCell>],
    ["blank text", <TextCell key="b">{"  "}</TextCell>],
    ["number", <NumberCell key="c" value={null} />],
    ["NaN", <NumberCell key="d" value={Number.NaN} />],
    ["empty number", <NumberCell key="e" value="" />],
    ["date", <DateCell key="f" value={undefined} />],
    ["invalid date", <DateCell key="g" value={new Date(Number.NaN)} />],
    ["text that is no date", <DateCell key="h" value="soon" />],
    ["person", <PersonCell key="i" name={null} />],
    ["status", <StatusCell key="j" tone="success" />],
    ["tags", <TagsCell key="k" tags={[]} />],
    ["link", <LinkCell key="l" href={undefined} />],
    ["id", <CopyCell key="m" value={null} />],
    ["boolean", <BooleanCell key="n" value={null} />],
    ["progress", <ProgressCell key="o" value={Number.NaN} />],
    ["bar", <BarCell key="p" value={null} max={10} />],
    ["trend of one value", <TrendCell key="q" values={[3, null]} />],
  ])("is a dash with its words: %s", (_, cell) => {
    expect(text(cell)).toBe("–No value");
  });

  it("says it in your words", () => {
    expect(text(<NumberCell value={null} emptyLabel="Unbekannt" />)).toBe("–Unbekannt");
  });
});

describe("NumberCell", () => {
  it("draws zero", () => {
    expect(text(<NumberCell value={0} locale="en" />)).toBe("0");
  });

  it("tints by five steps and keeps to the ends", () => {
    const { container } = render(
      [-5, 0, 50, 99, 100, 500].map((value) => (
        <NumberCell key={value} value={value} scale={{ min: 0, max: 100 }} />
      )),
    );
    const steps = [...container.querySelectorAll<HTMLElement>("[data-slot=number-cell]")].map(
      (cell) => cell.dataset.step,
    );
    expect(steps).toEqual(["1", "1", "3", "5", "5", "5"]);
  });

  it("makes no colour of numbers that are all the same", () => {
    const { container } = render(<NumberCell value={7} scale={{ min: 7, max: 7 }} />);
    expect(container.querySelector("[data-step='1']")).not.toBeNull();
  });

  it("makes few formatters for a thousand cells", () => {
    const made = vi.spyOn(Intl, "NumberFormat");
    render(
      Array.from({ length: 1000 }, (_, amount) => amount).map((amount) => (
        <NumberCell
          key={amount}
          value={amount}
          format={{ style: "currency", currency: "EUR" }}
          locale="en"
        />
      )),
    );
    expect(made.mock.calls.length).toBeLessThan(10);
    made.mockRestore();
  });
});

describe("DateCell", () => {
  it.each(["America/New_York", "Pacific/Auckland", "UTC"])("keeps a day that day in %s", (zone) => {
    expect(text(<DateCell value="2026-03-29" timeZone={zone} locale="en-GB" />)).toBe(
      "29 Mar 2026",
    );
  });

  it("writes a moment as the day it is there", () => {
    const at = "2026-03-29T23:30:00Z";
    expect(text(<DateCell value={at} timeZone="Pacific/Auckland" locale="en-GB" />)).toBe(
      "30 Mar 2026",
    );
  });
});

describe("the words beside a drawing", () => {
  it("says yes and no", () => {
    expect(text(<BooleanCell value />)).toBe("Yes");
    expect(text(<BooleanCell value={false} labels={{ false: "Offen" }} />)).toBe("Offen");
  });

  it("shows the number of a bar and hides the bar", () => {
    const { container } = render(<ProgressCell value={0.62} locale="en" />);
    expect(container).toHaveTextContent("62%");
    expect(container.querySelector("[data-slot=cell-bar]")).toHaveAttribute("aria-hidden", "true");
  });

  it("tells a trend", () => {
    expect(text(<TrendCell values={[100, 90, 112]} locale="en" />)).toContain(
      "Up 12% over 3 points",
    );
    expect(text(<TrendCell values={[5, 5]} locale="en" />)).toContain("No change over 2 points");
  });

  it("makes no share of a start at zero", () => {
    const said = text(<TrendCell values={[0, 10]} locale="en" />);
    expect(said).toContain("Up over 2 points");
    expect(said).not.toContain("%");
  });
});

describe("what opens", () => {
  it("shows the other tags by keyboard, each once", async () => {
    const user = userEvent.setup();
    render(<TagsCell tags={["Frost", "Wind", "Frost", "Rain", "Snow", "Hail"]} label="Weather" />);
    await user.tab();
    expect(screen.getByRole("button", { name: "3 more" })).toHaveFocus();
    await user.keyboard("{Enter}");
    const open = await screen.findByRole("dialog", { name: "Weather" });
    expect(open).toHaveTextContent("RainSnowHail");
    await user.keyboard("{Escape}");
  });

  it("names the menu after the row, and draws its items only when it opens", async () => {
    const user = userEvent.setup();
    render(
      <ActionsCell label="order 1042">
        <MenuItem>Refund</MenuItem>
      </ActionsCell>,
    );
    expect(screen.queryByText("Refund")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Actions for order 1042" }));
    expect(within(await screen.findByRole("menu")).getByText("Refund")).toBeVisible();
  });

  it("copies the whole of an id that is cut", async () => {
    const user = userEvent.setup();
    const id = "prj_7Qm2XbT9aLkR4c";
    render(<CopyCell value={id} short />);
    await user.click(screen.getByRole("button", { name: `Copy ${id}` }));
    expect(await navigator.clipboard.readText()).toBe(id);
  });
});

describe("addresses", () => {
  it("shows an address without its beginning", () => {
    render(<LinkCell href="https://www.example.com/guide/" />);
    expect(screen.getByRole("link")).toHaveTextContent("example.com/guide");
  });

  it("makes no link of a script", () => {
    const address = ["javascript", "alert(1)"].join(":");
    render(<LinkCell href={address}>Press</LinkCell>);
    expect(screen.getByText("Press")).toBeVisible();
    expect(document.querySelector("a[href^='javascript']")).toBeNull();
  });
});

it("draws on the server what the browser draws", async () => {
  const cells = (
    <div>
      <NumberCell value={-1234.5} format={{ style: "currency", currency: "EUR" }} />
      <DateCell value="2026-03-29" />
      <TrendCell values={[1, 2, 3]} />
      <TagsCell tags={["a", "b", "c"]} />
      <TextCell lines={2}>A text</TextCell>
    </div>
  );
  const box = document.createElement("div");
  document.body.append(box);
  box.innerHTML = renderToString(cells);
  const faults = vi.spyOn(console, "error").mockImplementation(() => {});
  const recovered = vi.fn();
  const root = await act(async () => hydrateRoot(box, cells, { onRecoverableError: recovered }));
  expect(recovered).not.toHaveBeenCalled();
  expect(faults.mock.calls.map((call) => String(call[0]))).toEqual([]);
  faults.mockRestore();
  act(() => root.unmount());
  box.remove();
});
