import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { VennDiagram, type VennDiagramProps } from "./venn-diagram.js";

const two = {
  sets: [
    { id: "mail", label: "Mail", size: 165 },
    { id: "chat", label: "Chat", size: 85 },
  ],
  overlaps: [{ sets: ["mail", "chat"], size: 45 }],
};
const three = {
  sets: [...two.sets, { id: "calls", label: "Calls", size: 70 }],
  overlaps: [
    ...two.overlaps,
    { sets: ["mail", "calls"], size: 30 },
    { sets: ["chat", "calls"], size: 25 },
    { sets: ["calls", "chat", "mail"], size: 12 },
  ],
};
const chart = (props: Partial<VennDiagramProps> = {}) => (
  <VennDiagram {...two} label="Products" locale="en-US" {...props} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="venn-diagram-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Products" });
const said = () => slider().getAttribute("aria-valuetext");
const table = () =>
  within(screen.getByRole("table", { name: "Products" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

describe("VennDiagram", () => {
  it("goes through the parts by size, and says what each holds alone", () => {
    render(chart(three));
    // 165 - 45 - 30 + 12
    expect(said()).toBe("Only Mail: 102, 44% of all");
    const all = [said()];
    for (let i = 1; i < 7; i++) {
      fireEvent.change(slider(), { target: { value: `${i}` } });
      all.push(said());
    }
    expect(all.map((text) => text?.split(",")[0])).toEqual([
      "Only Mail: 102",
      "Only Mail and Chat: 33",
      "Only Chat: 27",
      "Only Calls: 27",
      "Only Mail and Calls: 18",
      "Only Chat and Calls: 13",
      "All three: 12",
    ]);
  });

  it("has every part with count and share in its table, and a summary", () => {
    render(chart());
    expect(table()).toEqual([
      ["Part", "Count", "Share"],
      ["Only Mail", "120", "58.5%"],
      ["Mail and Chat", "45", "22%"],
      ["Only Chat", "40", "19.5%"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "205 in all. Largest part: Only Mail, 120.",
    );
  });

  it("cuts an impossible overlap, and names it in the table", () => {
    render(chart({ overlaps: [{ sets: ["chat", "mail"], size: 200 }] }));
    expect(table().slice(1)).toEqual([
      ["Mail and Chat", "85", "51.5%"],
      ["Only Mail", "80", "48.5%"],
      ["Mail + Chat", "200 given, 85 drawn"],
    ]);
  });

  it("says when three circles can't show the numbers", () => {
    const pairs = [
      ["mail", "chat"],
      ["mail", "calls"],
      ["chat", "calls"],
    ].map((sets) => ({ sets, size: 45 }));
    const sets = three.sets.map((set) => ({ ...set, size: 100 }));
    const { rerender } = render(chart({ sets, overlaps: pairs }));
    expect(slots("note")[0]).toHaveTextContent("Approximate");
    rerender(chart({ sets, overlaps: pairs, proportional: false }));
    expect(slots("note")).toHaveLength(0);
    rerender(chart());
    expect(slots("note")).toHaveLength(0);
  });

  it("holds words in equal circles", async () => {
    render(
      chart({
        sets: [
          { id: "a", label: "Design" },
          { id: "b", label: "Code" },
        ],
        overlaps: [{ sets: ["a", "b"], label: "Both of them" }],
        proportional: false,
        items: { a: ["Type", "Colour"], "b&a": ["Motion"] },
      }),
    );
    const radii = slots("circle").map((circle) => circle.getAttribute("r"));
    expect(radii[0]).toBe(radii[1]);
    expect(slots("text").map((text) => text.textContent)).toEqual(["TypeColour", "Motion"]);
    expect(said()).toBe("Only Design: Type, Colour");
    expect(table()[3]).toEqual(["Both of them", "Motion"]);
  });

  it("writes words below that have no room in their part", () => {
    const many = Array.from({ length: 30 }, (_, i) => `Word ${i + 1}`);
    render(chart({ proportional: false, items: { mail: many, chat: ["One"] } }));
    expect(slots("text")[0]).toHaveTextContent("30");
    expect(slots("items").map((list) => list.textContent)).toEqual([
      `Only Mail ${many.join(", ")}`,
    ]);
  });

  it("draws the first three of more sets, and says so", () => {
    render(chart({ sets: [...three.sets, { id: "files", label: "Files", size: 10 }] }));
    expect(slots("circle")).toHaveLength(3);
    expect(slots("note")[0]).toHaveTextContent("Only the first three sets are drawn.");
  });

  it("picks a part, and lets go of it", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    fireEvent.change(slider(), { target: { value: "1" } });
    await userEvent.click(screen.getByRole("button", { name: "Select Mail and Chat" }));
    expect(onValueChange).toHaveBeenLastCalledWith("mail&chat", {
      sets: ["mail", "chat"],
      label: "Mail and Chat",
      size: 45,
      text: "45",
      share: "22%",
      items: [],
    });
    expect(slots("picked")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Deselect Mail and Chat" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
  });

  it("takes the ids of a value in any order", () => {
    render(chart({ value: "chat&mail" }));
    expect(said()).toContain("Mail and Chat");
    expect(slots("picked")).toHaveLength(1);
  });

  it("fades the other parts, and shows the part's numbers", async () => {
    render(chart());
    await userEvent.tab();
    const tooltip = document.querySelector('[data-slot="chart-tooltip"]');
    expect(tooltip).toHaveTextContent("Only MailCount12058.5% of all");
    expect(
      slots("part").filter((part) => part.getAttribute("class")?.includes("opacity-40")),
    ).toHaveLength(2);
  });

  it("writes shares, or nothing", () => {
    const { rerender } = render(chart({ showValues: "share" }));
    expect(slots("text").map((text) => text.textContent)).toEqual(["58.5%", "22%", "19.5%"]);
    rerender(chart({ showValues: "none" }));
    expect(slots("text")).toHaveLength(0);
  });

  it("is empty without sets or numbers", () => {
    const { rerender } = render(chart({ sets: [], overlaps: [] }));
    expect(slots("empty")[0]).toHaveTextContent("No data");
    rerender(chart({ sets: [{ id: "a", label: "A" }], overlaps: [] }));
    expect(slots("empty")).toHaveLength(1);
  });

  it("draws the finished picture on a server", () => {
    const html = renderToString(chart(three));
    expect(html.match(/venn-diagram-part"/g)).toHaveLength(7);
    expect(html).not.toContain("NaN");
  });
});
