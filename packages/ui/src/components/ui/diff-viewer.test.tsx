import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DiffComments, DiffFile, DiffStats, DiffViewer } from "./diff-viewer.js";

// What scrolls, what is copied by hand and what depends on the width is in e2e/items/diff-viewer.spec.ts.

const lines = Array.from({ length: 60 }, (_, i) => `const n${i + 1} = ${i + 1};`);
const before = `${lines.join("\n")}\n`;
const after = before.replace("n30 = 30", "n30 = 31").replace("n50 = 50;", "n50 = 50;\nadd(n50);");

const rows = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=diff-viewer-row]")].map((row) => ({
    kind: row.dataset.kind,
    text: [...row.querySelectorAll("[data-slot=diff-viewer-text]")].map((it) => it.textContent),
    said: [...row.querySelectorAll("[data-slot=diff-viewer-said]")].map((it) => it.textContent),
  }));

const patch = `diff --git a/src/one.ts b/src/one.ts
--- a/src/one.ts
+++ b/src/one.ts
@@ -10,2 +10,2 @@ function one() {
 const a = 1;
-const b = 2;
+const b = 3;
diff --git a/old.txt b/new.txt
similarity index 100%
rename from old.txt
rename to new.txt
diff --git a/logo.png b/logo.png
Binary files a/logo.png and b/logo.png differ
`;

describe("DiffViewer", () => {
  it("is a named table, with a word before each line that changed", () => {
    render(<DiffViewer before={before} after={after} title="numbers.ts" className="mine" />);
    const table = screen.getByRole("table", { name: "Changes in numbers.ts" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((it) => it.textContent),
    ).toEqual(["Old line", "New line", "Code"]);
    expect(rows().filter(({ kind }) => kind !== "same")).toEqual([
      { kind: "removed", text: ["const n30 = 30;"], said: ["Removed "] },
      { kind: "added", text: ["const n30 = 31;"], said: ["Added "] },
      { kind: "added", text: ["add(n50);"], said: ["Added "] },
    ]);
    expect(screen.getByText("2 lines added, 1 removed")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=diff-viewer]")).toHaveClass("mine");
  });

  it("puts two versions of a line in one row when it is split", () => {
    render(<DiffViewer before={before} after={after} layout="split" />);
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
    const changed = rows().filter(({ said }) => said.length > 0);
    expect(changed.map(({ text }) => text)).toEqual([
      ["const n30 = 30;", "const n30 = 31;"],
      ["add(n50);"],
    ]);
  });

  it("marks the words that changed, unless asked not to", () => {
    const words = () =>
      [...document.querySelectorAll("[data-slot=diff-viewer-word]")].map((it) => it.textContent);
    const { rerender } = render(<DiffViewer before={before} after={after} />);
    expect(words()).toEqual(["30", "31"]);
    rerender(<DiffViewer before={before} after={after} words={false} />);
    expect(words()).toEqual([]);
  });

  it("opens hidden lines in place, some or all, and keeps the focus", async () => {
    const user = userEvent.setup();
    render(<DiffViewer before={before} after={after} />);
    const count = () => rows().length;
    expect(count()).toBe(7 + 1 + 7);
    // The first gap opens from below only.
    expect(screen.queryByRole("button", { name: "Show 20 lines after line 0" })).toBeNull();
    const some = screen.getByRole("button", { name: "Show 20 lines before line 27" });
    await user.click(some);
    expect(count()).toBe(35);
    expect(screen.getByRole("row", { name: /const n7 = 7;/ })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Show 6 hidden lines" }));
    expect(count()).toBe(41);
    expect(screen.getByRole("row", { name: /const n1 = 1;/ })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Show 14 hidden lines" })).toBeInTheDocument();
  });

  it("forgets what was opened when the texts are others", () => {
    const { rerender } = render(<DiffViewer before={before} after={after} />);
    fireEvent.click(screen.getByRole("button", { name: "Show 26 hidden lines" }));
    rerender(<DiffViewer before={before} after={`${after}more();\n`} />);
    expect(screen.getByRole("button", { name: "Show 26 hidden lines" })).toBeInTheDocument();
  });

  it("says so when nothing changed, or only what can't be seen", () => {
    const { rerender } = render(<DiffViewer before="a" after="a" />);
    expect(screen.getByText("No changes")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    rerender(<DiffViewer before="a  b" after="a b" ignoreWhitespace />);
    expect(screen.getByText("Only spaces changed")).toBeInTheDocument();
    rerender(<DiffViewer before={"a\r\nb\r\n"} after={"a\nb\n"} />);
    expect(screen.getByText("The line ends changed from CRLF to LF")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    rerender(<DiffViewer before={"a\n"} after="a" />);
    expect(screen.getByText("No newline at the end")).toBeInTheDocument();
  });

  it("goes to the next and the previous change with n and p, but not from a field", () => {
    render(
      <DiffViewer
        before={before}
        after={after}
        notes={[{ line: 30, content: <input aria-label="Comment" /> }]}
      />,
    );
    const [first, second] = document.querySelectorAll<HTMLElement>("[data-change]");
    expect(first).toHaveAttribute("tabindex", "0");
    expect(second).toHaveAttribute("tabindex", "-1");
    first?.focus();
    fireEvent.keyDown(first as HTMLElement, { key: "n" });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("tabindex", "0");
    expect(first).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(second as HTMLElement, { key: "p" });
    expect(first).toHaveFocus();
    const field = screen.getByRole("textbox");
    field.focus();
    fireEvent.keyDown(field, { key: "n" });
    expect(field).toHaveFocus();
  });

  it("makes the numbers buttons with one stop, moved by the arrow keys", async () => {
    const user = userEvent.setup();
    const onLineClick = vi.fn();
    render(<DiffViewer {...{ before, after, onLineClick }} title="numbers.ts" layout="split" />);
    await user.tab();
    while (document.activeElement?.getAttribute("data-slot") !== "diff-viewer-line") {
      await user.tab();
    }
    expect(screen.getByRole("button", { name: "Old line 30" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "New line 30" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onLineClick.mock.calls[0]?.[0]).toEqual({ side: "after", line: 31, file: "numbers.ts" });
    await user.keyboard("n");
    expect(screen.getByRole("button", { name: "New line 51" })).toHaveFocus();
    expect(document.querySelectorAll("button[tabindex='0'][data-line]")).toHaveLength(1);
  });

  it("shows a comment below its line, also where the lines are hidden", () => {
    render(
      <DiffViewer
        before={before}
        after={after}
        notes={[
          { line: 10, content: <DiffComments className="own">Why ten?</DiffComments> },
          { side: "before", line: 30, content: "It was right" },
        ]}
      />,
    );
    const above = screen.getByText("Why ten?").closest("tr")?.previousElementSibling;
    expect(above).toHaveTextContent("const n10 = 10;");
    expect(screen.getByText("Why ten?")).toHaveClass("own");
    expect(
      screen.getByText("It was right").closest("tr")?.previousElementSibling,
    ).toHaveTextContent("const n30 = 30;");
  });

  it("draws no line again while somebody writes a comment", () => {
    const line = vi.fn((_: string, value: number) => `Line ${value}`);
    const labels = { line };
    const page = (text: string) => (
      <DiffViewer
        {...{ before, after, labels }}
        onLineClick={() => {}}
        notes={[{ line: 30, content: <textarea aria-label="Comment" value={text} readOnly /> }]}
      />
    );
    const { rerender } = render(page(""));
    expect(line.mock.calls.length).toBeGreaterThan(10);
    line.mockClear();
    rerender(page("Why"));
    expect(screen.getByRole("textbox")).toHaveValue("Why");
    // Only the numbers of the line that it stands below.
    expect(line.mock.calls.length).toBeLessThan(3);
  });

  it("keeps one stop for Tab when the texts change", () => {
    const { rerender } = render(<DiffViewer {...{ before, after }} title="a.ts" />);
    const stops = () => document.querySelectorAll("tr[tabindex='0']");
    fireEvent.keyDown(screen.getByRole("group", { name: "a.ts" }), { key: "n" });
    fireEvent.keyDown(document.activeElement as Element, { key: "n" });
    expect(stops()).toHaveLength(1);
    expect(stops()[0]).toHaveTextContent("add(n50);");
    rerender(
      <DiffViewer {...{ before }} after={before.replace("30 = 30", "30 = 31")} title="a.ts" />,
    );
    expect(stops()).toHaveLength(1);
    expect(stops()[0]).toHaveTextContent("n30 = 30");
  });

  it("closes a file with too many changes until somebody asks", async () => {
    const user = userEvent.setup();
    render(<DiffViewer before={before} after={after} limit={2} />);
    expect(screen.getByText("3 changed lines")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show the changes" }));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(document.querySelector("[data-change]")).toHaveFocus();
  });

  it("reads prose as one text", () => {
    render(
      <DiffViewer prose before="We open at nine on Monday." after="We open at ten on Monday." />,
    );
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("deletion")).toHaveTextContent("Removed: nine");
    expect(screen.getByRole("insertion")).toHaveTextContent("Added: ten");
  });

  it("colours each side with the highlighter it is given, in the language of the file's name", () => {
    const highlight = vi.fn((code: string) =>
      code.split("\n").map((text) => [{ text, kind: "string" as const }]),
    );
    render(<DiffViewer before="a\nb" after="a\nc" title="notes.PY" highlight={highlight} />);
    expect(highlight.mock.calls).toEqual([
      ["a\\nb", "py"],
      ["a\\nc", "py"],
    ]);
  });
});

describe("a patch", () => {
  it("shows each file, and why one has no lines", () => {
    render(<DiffViewer patch={patch} />);
    expect(screen.getByText("3 files changed")).toBeInTheDocument();
    const moved = screen.getByRole("group", { name: "new.txt" });
    expect(moved).toHaveTextContent(/old\.txt.*new\.txt.*Renamed.*Renamed without changes/);
    expect(screen.getByRole("group", { name: "logo.png" })).toHaveTextContent("A binary file");
    expect(screen.getByText("9 lines not shown · function one() {")).toBeInTheDocument();
    // It doesn't hold these lines, so there is nothing to open.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("tells of a comment on a line that it doesn't hold", () => {
    render(
      <DiffViewer
        patch={patch}
        notes={[
          { file: "src/one.ts", line: 90, content: "Look here" },
          { file: "src/one.ts", line: 11, content: "Three?" },
        ]}
      />,
    );
    expect(screen.getAllByText(/Look here/)).toHaveLength(1);
    expect(screen.getByText("New line 90")).toBeInTheDocument();
    expect(screen.queryByText("New line 11")).toBeNull();
  });

  it("folds a file once it was viewed", async () => {
    const user = userEvent.setup();
    const onViewedChange = vi.fn();
    render(<DiffViewer patch={patch} collapsible onViewedChange={onViewedChange} />);
    const file = screen.getByRole("group", { name: "src/one.ts" });
    const fold = within(file).getByRole("button", { name: "Changes in src/one.ts" });
    expect(fold).toHaveAttribute("aria-expanded", "true");
    await user.click(within(file).getByRole("checkbox", { name: "Viewed" }));
    expect(onViewedChange.mock.calls).toEqual([[["src/one.ts"]]]);
    expect(fold).toHaveAttribute("aria-expanded", "false");
    expect(within(file).queryByRole("table")).toBeNull();
    await user.click(fold);
    expect(within(file).getByRole("table")).toBeInTheDocument();
    expect(within(file).getByRole("checkbox")).toBeChecked();
  });

  it("says that an empty one changes nothing", () => {
    render(<DiffViewer patch="" />);
    expect(screen.getByText("No changes")).toBeInTheDocument();
  });
});

describe("DiffFile", () => {
  it("folds with its tick, and not when the app refuses that", async () => {
    const user = userEvent.setup();
    const file = (viewed: boolean) => (
      <DiffFile {...{ before, after, viewed }} title="a.ts" collapsible />
    );
    const { rerender } = render(file(false));
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("table")).toBeInTheDocument();
    rerender(file(true));
    expect(screen.queryByRole("table")).toBeNull();
    rerender(file(false));
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("leaves open and viewed to its owner", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <DiffFile
        {...{ before, after, onOpenChange }}
        title="a.ts"
        collapsible
        open
        viewed={false}
        actions={<button type="button">More</button>}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Changes in a.ts" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
  });
});

it("DiffStats gives each side at least one of the five blocks", () => {
  const blocks = () =>
    [...document.querySelectorAll("[data-slot=diff-stats-block]")]
      .map(({ className }) =>
        className.includes("bg-success") ? "+" : className.includes("bg-destructive") ? "-" : ".",
      )
      .join("");
  const { rerender } = render(<DiffStats added={1200} removed={1} />);
  expect(blocks()).toBe("++++-");
  expect(screen.getByText("1,200 lines added, 1 removed")).toBeInTheDocument();
  rerender(<DiffStats added={2} removed={1} />);
  expect(blocks()).toBe("++-..");
  rerender(<DiffStats added={0} removed={0} />);
  expect(blocks()).toBe(".....");
  rerender(<DiffStats added={1} removed={900} />);
  expect(blocks()).toBe("+----");
  rerender(<DiffStats added={40} removed={40} />);
  expect(blocks()).toBe("++--.");
});
