import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdjacencyMatrix, type AdjacencyMatrixProps } from "./adjacency-matrix.js";

const nodes = [
  { id: "mail", name: "Mail", group: "Send" },
  { id: "bill", name: "Billing", group: "Money" },
  { id: "text", name: "Text", group: "Send" },
];
const links = [
  { source: "bill", target: "mail", value: 3 },
  { source: "mail", target: "text", value: 1 },
  { source: "text", target: "mail", value: 9 },
  { source: "text", target: "text", value: 2 },
];
const chart = (props: Partial<AdjacencyMatrixProps> = {}) => (
  <AdjacencyMatrix nodes={nodes} links={links} label="Services" locale="en-US" {...props} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="adjacency-matrix-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Services" });
const said = () => slider().getAttribute("aria-valuetext");
const rowNames = () => slots("row-name").map((name) => name.textContent);
/** What stands in each cell, row by row: "" for no link. */
const cells = () => slots("cell").map((cell) => cell.textContent);

describe("AdjacencyMatrix", () => {
  it("goes from the row to the column", () => {
    render(chart({ order: "data" }));
    expect(rowNames()).toEqual(["Mail", "Billing", "Text"]);
    expect(cells()).toEqual(["", "", "1", "3", "", "", "9", "", "2"]);
  });

  it("puts groups together, with their names above", () => {
    render(chart());
    expect(rowNames()).toEqual(["Mail", "Text", "Billing"]);
    expect(slots("group").map((group) => group.textContent)).toEqual(["Send", "Money"]);
  });

  it("fills both halves without a direction, and lists each link once", () => {
    render(chart({ order: "data", directed: false }));
    expect(cells()).toEqual(["", "3", "10", "3", "", "", "10", "", "2"]);
    expect(screen.getByRole("table")).toHaveTextContent("BillingMail3");
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(4);
    expect(said()).toBe("Mail and Billing: 3");
  });

  it("says a link and the way back, and steps over what is empty by the Page keys", async () => {
    render(chart({ order: "data" }));
    expect(said()).toBe("Mail to Text: 1. Text to Mail: 9");
    await userEvent.tab();
    await userEvent.keyboard("{PageDown}");
    expect(said()).toBe("Billing to Mail: 3. Mail to Billing: no link");
    await userEvent.keyboard("{PageDown}{PageDown}");
    expect(said()).toBe("Text to Text: 2");
    await userEvent.keyboard("{PageUp}{ArrowUp}");
    expect(said()).toBe("Billing to Mail: 3. Mail to Billing: no link");
    await userEvent.keyboard("{ArrowRight}");
    expect(said()).toBe("Billing to Billing: no link");
  });

  it("takes sentences of one's own", () => {
    render(
      chart({
        order: "data",
        linkLabel: "{from} uses {to}, {value} times",
        noLinkLabel: "{from} doesn't use {to}",
      }),
    );
    expect(said()).toBe("Mail uses Text, 1 times. Text uses Mail, 9 times");
  });

  it("marks pairs that point at each other", () => {
    render(chart({ order: "data", showCycles: true }));
    expect(cells()).toEqual(["", "", "1⇄", "3", "", "", "9⇄", "", "2"]);
    expect(slots("cell")[2]?.style.background).toContain("linear-gradient");
    expect(slots("cell")[3]?.style.background).not.toContain("linear-gradient");
    expect(slots("cycles")[0]).toHaveTextContent("Linked both ways");
  });

  it("lets readers choose the order, and stays on their pair", async () => {
    const onOrderChange = vi.fn();
    render(chart({ defaultOrder: "data", orderSelect: true, onOrderChange }));
    slider().focus();
    await userEvent.keyboard("{PageDown}");
    expect(said()).toContain("Billing to Mail: 3");
    await userEvent.click(screen.getByRole("combobox", { name: "Order" }));
    await userEvent.click(await screen.findByRole("option", { name: "By name" }));
    expect(onOrderChange).toHaveBeenLastCalledWith("name");
    expect(rowNames()).toEqual(["Billing", "Mail", "Text"]);
    expect(said()).toContain("Billing to Mail: 3");
  });

  it("offers no order by group without groups", async () => {
    render(chart({ nodes: undefined, orderSelect: true }));
    await userEvent.click(screen.getByRole("combobox", { name: "Order" }));
    expect((await screen.findAllByRole("option")).map((option) => option.textContent)).toEqual([
      "As given",
      "By name",
      "By links",
    ]);
  });

  it("picks a link, and nothing where there is none", async () => {
    const onValueChange = vi.fn();
    render(chart({ order: "data", onValueChange }));
    expect(screen.getByText("Point at a link to select it")).toBeInTheDocument();
    slider().focus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(
      "mail>text",
      expect.objectContaining({ source: "mail", target: "text", value: 1 }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Deselect Mail to Text" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
    slider().focus();
    await userEvent.keyboard("{Home}{Enter}");
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes the two ids in either order where links have no direction", async () => {
    const onValueChange = vi.fn();
    render(chart({ order: "data", directed: false, value: "mail>bill", onValueChange }));
    expect(slots("picked")).toHaveLength(1);
    slider().focus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
  });

  it("shades by the value where there is no group to colour by", () => {
    render(chart({ nodes: undefined, colorBy: "group" }));
    // The legend explains the colours that are there.
    const steps = slots("legend-swatch").map((step) =>
      step.style.getPropertyValue("--chart-color"),
    );
    const fills = slots("cell").flatMap((cell) =>
      cell.textContent ? [cell.style.background] : [],
    );
    expect(steps.length).toBeGreaterThan(0);
    for (const fill of fills) expect(steps).toContain(fill);
  });

  it("says linked where links have no value", () => {
    render(chart({ links: links.map(({ source, target }) => ({ source, target })) }));
    expect(said()).toBe("Mail to Text: Linked. Text to Mail: Linked");
    expect(slots("legend")).toHaveLength(0);
    // The groups give the colours then.
    expect(document.querySelector('[data-slot="chart-legend"]')).toHaveTextContent(
      "SendMoneyBetween groups",
    );
  });

  it("sums itself up, and lists its links in the table", () => {
    render(chart());
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Nodes: 3. Links: 4. Pairs linked both ways: 1.",
    );
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows.map((row) => Array.from(row.children, (cell) => cell.textContent))).toEqual([
      ["From", "To", "Value"],
      ["Billing", "Mail", "3"],
      ["Mail", "Text", "1"],
      ["Text", "Mail", "9"],
      ["Text", "Text", "2"],
    ]);
  });

  it("draws a large network as one shape for each colour", () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ id: `n${i}` }));
    const lines = many.flatMap(({ id }, i) =>
      [1, 7, 20].map((step) => ({ source: id, target: `n${(i + step) % 80}`, value: step })),
    );
    render(chart({ nodes: many, links: lines, showCycles: true }));
    expect(slots("cell")).toHaveLength(0);
    // Three values, and two grounds.
    expect(slots("shape").length).toBeLessThan(8);
    for (const shape of slots("shape")) expect(shape.style.fill).not.toContain("gradient");
  });

  it("is empty without nodes, and drawn without links", () => {
    const { rerender } = render(chart({ nodes: [], links: [] }));
    expect(slots("empty")).toHaveLength(1);
    rerender(chart({ links: [] }));
    expect(slots("cell")).toHaveLength(9);
    expect(said()).toBe("Mail to Mail: no link");
  });

  it("draws the finished matrix on a server", () => {
    expect(renderToString(chart()).match(/adjacency-matrix-cell"/g)).toHaveLength(9);
  });
});
