import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SupportTable, type SupportTableProps } from "./support-table.js";

const columns = [
  { id: "web", label: "Web" },
  { id: "phone", label: "Phone" },
  { id: "watch", label: "Watch" },
];
const slow = "Takes a minute.";
const rows = [
  { id: "read", label: "Read", cells: { web: "yes", phone: "yes", watch: "yes" } },
  {
    id: "print",
    label: "Print",
    href: "/print",
    description: "On paper",
    cells: {
      web: { state: "yes", since: "3.1" },
      phone: { state: "partly", note: "One page at a time." },
      watch: "no",
    },
  },
  {
    id: "export",
    label: "Export",
    cells: { web: { state: "partly", note: slow }, phone: { state: "yes", note: slow } },
  },
  { id: "fly", label: "Fly", cells: { web: "no", phone: "no", watch: "no" } },
] as const;

const Works = forwardRef<HTMLElement, Partial<SupportTableProps>>((props, ref) => (
  <SupportTable
    ref={ref}
    label="What works where"
    locale="en-US"
    columns={columns}
    rows={rows}
    {...props}
  />
));

/** The cells of a row as a screen reader has them. */
const cellsOf = (name: string) =>
  within(screen.getByRole("row", { name: new RegExp(`^${name}`) }))
    .getAllByRole("cell")
    .map((cell) => cell.textContent?.replaceAll("\u2060", ""));
const names = () => screen.getAllByRole("rowheader").map((head) => head.textContent);
const beNarrow = (width = 320) =>
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SupportTable", () => {
  it("is a table with heads for its columns and rows, and a word for each sign", async () => {
    const { container } = render(<Works />);
    const table = screen.getByRole("table", { name: "What works where" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((head) => head.textContent),
    ).toEqual(["Feature", "Web", "Phone", "Watch"]);
    expect(cellsOf("Read")).toEqual(["Yes", "Yes", "Yes"]);
    expect(cellsOf("Print")).toEqual(["Yes since 3.1", "Partly1", "No"]);
    // What is left out isn't a no.
    expect(cellsOf("Export")).toEqual(["Partly2", "Yes2", "Not known"]);
    expect(screen.getByRole("link", { name: "Print" })).toHaveAttribute("href", "/print");
    expect(screen.getByText("On paper")).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("numbers each note once, with a way back to every place", () => {
    render(<Works />);
    const list = screen.getByRole("doc-endnotes", { name: "Notes" });
    const notes = within(list).getAllByRole("listitem");
    expect(notes).toHaveLength(2);
    expect(notes[0]).toHaveTextContent("One page at a time.");
    expect(notes[1]).toHaveTextContent("Takes a minute.");
    expect(within(notes[1] as HTMLElement).getAllByRole("doc-backlink")).toHaveLength(2);
    expect(screen.getAllByRole("doc-noteref", { name: "Note 2" })).toHaveLength(2);
  });

  it("shows a note where its number is pressed", async () => {
    render(<Works notes="popover" />);
    expect(screen.queryByRole("doc-endnotes")).toBeNull();
    fireEvent.click(screen.getByRole("doc-noteref", { name: "Note 1" }));
    const popup = await screen.findByRole("dialog", { name: "Note 1" });
    expect(popup).toHaveTextContent("One page at a time.");
    // On paper they stand below, in the same order.
    const printed = document.querySelectorAll("[data-slot=support-table-printed-note]");
    expect([...printed].map((note) => note.textContent)).toEqual(["One page at a time.", slow]);
    // Without scripts the numbers lead there.
    const goals = screen.getAllByRole("doc-noteref").map((link) => link.getAttribute("href"));
    expect(new Set(goals)).toEqual(
      new Set([...printed].map(({ id }) => `#${encodeURIComponent(id)}`)),
    );
  });

  it("leaves only the differences, and says how many rows are the same", () => {
    vi.useFakeTimers();
    try {
      const onDifferencesOnlyChange = vi.fn();
      render(<Works onDifferencesOnlyChange={onDifferencesOnlyChange} />);
      fireEvent.click(screen.getByRole("switch", { name: "Only differences" }));
      expect(onDifferencesOnlyChange).toHaveBeenCalledWith(true);
      expect(names()).toEqual(["PrintOn paper", "Export"]);
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getAllByText("2 rows are the same")).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("takes what isn't known for a difference, and says so when nothing differs", () => {
    const { rerender } = render(
      <Works
        differencesOnly
        rows={[
          { id: "a", label: "A", cells: { web: "no", phone: "no" } },
          { id: "b", label: "B", cells: { web: "no", phone: "no", watch: "no" } },
        ]}
      />,
    );
    expect(names()).toEqual(["A"]);
    expect(screen.getByText("1 row is the same")).toBeInTheDocument();
    rerender(<Works differencesOnly rows={rows.slice(0, 1)} />);
    expect(screen.getByText("They are the same in all of this")).toBeInTheDocument();
  });

  it("numbers only the notes that can be seen", () => {
    const more = [
      {
        id: "all",
        label: "All",
        cells: {
          web: { state: "yes", note: "Hidden with its row." },
          phone: "yes",
          watch: "yes",
        },
      },
      ...rows,
    ] as const;
    render(<Works rows={more} differencesOnly />);
    expect(screen.queryByText("Hidden with its row.")).toBeNull();
    expect(screen.getByRole("doc-noteref", { name: "Note 1" })).toBeInTheDocument();
    expect(screen.queryByRole("doc-noteref", { name: "Note 3" })).toBeNull();
  });

  it("adds up the share of the audience", () => {
    render(<Works share={{ web: 61.25, phone: 30 }} />);
    expect(cellsOf("Read").at(-1)).toBe("91.3%");
    expect(cellsOf("Print").at(-1)).toBe("61.3% + 30% partly");
    expect(cellsOf("Fly").at(-1)).toBe("0%");
  });

  it("puts columns and rows under the heads of their groups", () => {
    render(
      <Works
        columns={[
          { id: "web", label: "3", group: "Web" },
          { id: "phone", label: "2", group: "Web" },
          { id: "watch", label: "Watch" },
        ]}
        rows={rows.map((row, i) => ({ ...row, group: i < 2 ? "Paper" : "Files" }))}
      />,
    );
    const group = screen.getByRole("columnheader", { name: "Web" });
    expect(group).toHaveAttribute("scope", "colgroup");
    expect(group).toHaveAttribute("colspan", "2");
    expect(screen.getByRole("columnheader", { name: "Watch" })).toHaveAttribute("rowspan", "2");
    expect(screen.getByText("Paper").closest("th")).toHaveAttribute("scope", "rowgroup");
    expect(document.querySelectorAll("tbody")).toHaveLength(2);
  });

  it("puts a pinned column first, with the name of its group", () => {
    render(
      <Works
        columns={[
          { id: "web", label: "3", group: "Web" },
          { id: "phone", label: "2", group: "Web", pinned: true },
          { id: "watch", label: "1", group: "Web" },
        ]}
      />,
    );
    const heads = screen.getAllByRole("columnheader").map((head) => head.textContent);
    expect(heads).toEqual(["Feature", "Web 2", "Web", "3", "1"]);
    expect(cellsOf("Print")).toEqual(["Partly1", "Yes since 3.1", "No"]);
  });

  it("explains the signs that are there, unless it is told not to", () => {
    const { rerender } = render(<Works rows={rows.slice(0, 1)} />);
    const legend = screen.getByRole("list", { name: "Signs" });
    expect(legend).toHaveTextContent(/^Yes$/);
    rerender(<Works legend={false} />);
    expect(screen.queryByRole("list", { name: "Signs" })).toBeNull();
  });

  it("speaks another language, and gives its element", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Works
        ref={ref}
        id="support"
        className="mt-4"
        labels={{ yes: "Ja", since: (since) => `seit ${since}`, notes: "Anmerkungen" }}
      />,
    );
    expect(ref.current).toHaveAttribute("id", "support");
    expect(ref.current).toHaveClass("mt-4");
    expect(cellsOf("Print")[0]).toBe("Ja seit 3.1");
    expect(screen.getByRole("heading", { name: "Anmerkungen", level: 3 })).toBeInTheDocument();
  });

  it("has something to say without rows", () => {
    render(<Works rows={[]} />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Nothing to show yet")).toBeInTheDocument();
  });

  it("warns of a partly without a note", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Works />);
    expect(warn).not.toHaveBeenCalled();
    rerender(<Works rows={[{ id: "a", label: "A", cells: { web: "partly", phone: "no" } }]} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("a in web");
  });
});

describe("SupportTable on a phone", () => {
  it("shows one column, and another one from its list", () => {
    beNarrow();
    const onColumnChange = vi.fn();
    render(<Works onColumnChange={onColumnChange} share={{ web: 60, phone: 30 }} />);
    expect(cellsOf("Print")).toEqual(["Yes since 3.1"]);
    expect(screen.getByText("Print").closest("th")).toHaveTextContent("Share 60% + 30% partly");
    // Only the notes of this column.
    expect(screen.getByRole("doc-noteref", { name: "Note 1" })).toBeInTheDocument();
    expect(screen.queryByText("One page at a time.")).toBeNull();

    const list = screen.getByRole("combobox", { name: "Show" });
    expect(within(list).getAllByRole("option")).toHaveLength(3);
    fireEvent.change(list, { target: { value: "phone" } });
    expect(onColumnChange).toHaveBeenCalledWith("phone");
    expect(cellsOf("Print")).toEqual(["Partly1"]);
    expect(screen.getByRole("columnheader", { name: "Phone" })).toBeInTheDocument();
  });

  it("begins with the column it is told to, or the first when there is none like it", () => {
    beNarrow();
    const { unmount } = render(<Works defaultColumn="watch" />);
    expect(cellsOf("Print")).toEqual(["No"]);
    unmount();
    render(<Works defaultColumn="fridge" />);
    expect(cellsOf("Print")).toEqual(["Yes since 3.1"]);
  });

  it("still compares all columns when it leaves only the differences", () => {
    beNarrow();
    render(<Works defaultDifferencesOnly defaultColumn="web" />);
    expect(names()).toEqual(["PrintOn paper", "Export"]);
  });

  it("has room for two columns", () => {
    beNarrow();
    render(<Works columns={columns.slice(0, 2)} />);
    expect(cellsOf("Read")).toEqual(["Yes", "Yes"]);
    expect(screen.queryByRole("combobox")).toBeNull();
  });
});

it("a server writes all columns, and the list that CSS shows on a phone", () => {
  const html = renderToString(<Works />);
  expect(html.match(/<td/g)).toHaveLength(12);
  expect(html).toContain("<select");
});
