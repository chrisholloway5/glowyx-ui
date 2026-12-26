import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CommitGraph, type CommitGraphCommit, type CommitGraphProps } from "./commit-graph.js";

const commits: CommitGraphCommit[] = [
  {
    id: "aa11111111",
    parents: ["bb22222222", "cc33333333"],
    message: "Merge the search field",
    author: "Ines",
    date: "3 March",
    refs: [
      { name: "main", kind: "current" },
      { name: "v2.0", kind: "tag" },
      { name: "release" },
      { name: "staging" },
    ],
  },
  { id: "cc33333333", parents: ["dd44444444"], message: "Search as people type", author: "Tobias" },
  { id: "bb22222222", parents: ["dd44444444"], message: "Mend the footer", href: "/bb2" },
  { id: "dd44444444", parents: [], message: "Begin" },
];
const graph = (props: Partial<CommitGraphProps> = {}) => (
  <CommitGraph commits={commits} label="History" locale="en-US" {...props} />
);
const slots = (name: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="commit-graph-${name}"]`));
const bodyRows = () => screen.getAllByRole("row").slice(1);
/** What a screen reader gets of an element. */
const read = (element: Element) => {
  const copy = element.cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return copy.textContent;
};
const many = (count: number, from = 0): CommitGraphCommit[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `id-${from + i}`,
    parents: [`id-${from + i + 1}`],
    message: `Change ${from + i}`,
  }));

describe("CommitGraph", () => {
  it("counts the names without room, the plus first from right to left too", () => {
    render(graph());
    const [count] = slots("ref-count");
    expect(count).toHaveTextContent("+2");
    expect(count).toHaveAttribute("dir", "ltr");
  });

  it("is a table with a header for each column, in a figure with a name", () => {
    render(graph());
    expect(screen.getByRole("figure", { name: "History" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "History" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((head) => head.textContent),
    ).toEqual(["Message", "Author", "Date", "ID"]);
    expect(screen.queryByRole("slider")).toBeNull();
    expect(slots("id").map((id) => id.textContent)).toEqual([
      "aa11111",
      "cc33333",
      "bb22222",
      "dd44444",
    ]);
  });

  it("tells merges, the first commit, branches and tags in words", () => {
    render(graph());
    const cells = bodyRows().map((row) => read(within(row).getAllByRole("cell")[0] as Element));
    expect(cells).toEqual([
      "Merge the search field, Merge of bb22222 and cc33333Current branch: mainTag: v2.0Branch: release, Branch: staging",
      "Search as people type",
      "Mend the footer",
      "Begin, First commit",
    ]);
  });

  it("draws its lines for the eye alone, and a merge with a hollow dot", () => {
    render(graph());
    const drawings = slots("lines");
    expect(drawings).toHaveLength(4);
    for (const lines of drawings) expect(lines).toHaveAttribute("aria-hidden", "true");
    expect(slots("dot").map((dot) => dot.classList.contains("fill-card"))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    // The branch stands in the second lane.
    expect(slots("dot").map((dot) => dot.getAttribute("cx"))).toEqual(["10", "26", "10", "10"]);
  });

  it("shares the last lane among the rest, dashed", () => {
    const tips = ["a", "b", "c", "d"].map((id) => ({ id, parents: ["z"], message: id }));
    render(graph({ commits: tips, maxLanes: 2 }));
    expect(slots("dot").map((dot) => dot.getAttribute("cx"))).toEqual(["10", "26", "26", "26"]);
    const dashed = (row: number) =>
      slots("line", slots("lines")[row] as HTMLElement).some((l) =>
        l.hasAttribute("stroke-dasharray"),
      );
    expect([0, 1, 2, 3].map(dashed)).toEqual([false, false, true, true]);
  });

  it("leaves out what isn't asked for, and a column that nothing has", () => {
    const { rerender } = render(graph({ columns: ["id"] }));
    const heads = () => screen.getAllByRole("columnheader").map((head) => head.textContent);
    expect(heads()).toEqual(["Message", "ID"]);
    expect(slots("refs")).toHaveLength(0);
    rerender(graph({ commits: many(3) }));
    expect(heads()).toEqual(["Message", "ID"]);
    rerender(graph({ columns: [] }));
    expect(heads()).toEqual(["Message"]);
  });

  it("writes ids as long as it is told", () => {
    render(graph({ shortId: 4 }));
    expect(slots("id")[0]).toHaveTextContent(/^aa11$/);
    expect(screen.getByText(/Merge of bb22 and cc33/)).toBeInTheDocument();
  });

  it("picks a change and lets go of it, by itself or as it is told", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(graph({ onValueChange }));
    const button = () => screen.getByRole("button", { name: "Search as people type" });
    expect(button()).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(bodyRows()[1]).toHaveAttribute("data-selected");
    await userEvent.click(button());
    expect(onValueChange.mock.calls).toEqual([["cc33333333"], [null]]);
    rerender(graph({ onValueChange, value: "dd44444444" }));
    await userEvent.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "false");
    expect(bodyRows()[3]).toHaveAttribute("data-selected");
  });

  it("shows all names of the picked change, and its whole message", () => {
    render(graph({ defaultValue: "aa11111111" }));
    expect(slots("ref-name").map((name) => name.textContent)).toEqual([
      "main",
      "v2.0",
      "release",
      "staging",
    ]);
    expect(slots("text")[0]).not.toHaveClass("truncate");
    expect(slots("text")[1]).toHaveClass("truncate");
  });

  it("makes a link of a message that leads somewhere, and nothing to press of the others", () => {
    render(graph());
    expect(screen.getByRole("link", { name: "Mend the footer" })).toHaveAttribute("href", "/bb2");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says which link is the picked one", () => {
    const { rerender } = render(graph({ value: "bb22222222" }));
    const link = () => screen.getByRole("link", { name: "Mend the footer" });
    expect(link()).toHaveAttribute("aria-current", "true");
    rerender(graph({ value: null }));
    expect(link()).not.toHaveAttribute("aria-current");
  });

  it("draws a change that comes twice once", () => {
    render(graph({ commits: [...commits, commits[3] as CommitGraphCommit] }));
    expect(bodyRows()).toHaveLength(4);
  });

  it("draws only some rows of a long list, and says how many there are", () => {
    render(graph({ commits: many(1000) }));
    expect(screen.getByRole("table")).toHaveAttribute("aria-rowcount", "1001");
    expect(slots("text").length).toBeLessThan(100);
    expect(slots("text")[0]?.closest("tr")).toHaveAttribute("aria-rowindex", "2");
  });

  it("asks for older ones, waits for them, and offers another try", async () => {
    let settle: { done: () => void; fail: () => void } | undefined;
    const onLoadMore = vi.fn(
      () =>
        new Promise<void>((done, fail) => {
          settle = { done, fail: () => fail(new Error("offline")) };
        }),
    );
    const { rerender } = render(graph({ hasMore: true, onLoadMore }));
    await userEvent.click(screen.getByRole("button", { name: "Show older" }));
    expect(screen.getByRole("button", { name: "Loading" })).toBeInTheDocument();
    await act(async () => settle?.fail());
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    rerender(graph({ commits: [...commits, ...many(1)], hasMore: false, onLoadMore }));
    await act(async () => settle?.done());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says that there is nothing, or that it loads", () => {
    const { rerender } = render(graph({ commits: [], emptyLabel: "No changes yet" }));
    expect(screen.getByText("No changes yet")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    rerender(graph({ commits: [], loading: true }));
    expect(screen.getByText("Loading")).toBeInTheDocument();
  });

  it("speaks another language", () => {
    render(
      graph({
        locale: "de-DE",
        text: { message: "Nachricht", merge: "Führt {commits} zusammen", current: "Aktuell:" },
      }),
    );
    expect(screen.getByRole("columnheader", { name: "Nachricht" })).toBeInTheDocument();
    expect(screen.getByText(/Führt bb22222 und cc33333 zusammen/)).toBeInTheDocument();
    expect(slots("ref-kind")[0]).toHaveTextContent("Aktuell:");
  });

  it("is whole on a server", () => {
    const html = renderToString(graph());
    expect(html).toContain("Search as people type");
    expect(html).toContain('data-slot="commit-graph-dot"');
  });
});
