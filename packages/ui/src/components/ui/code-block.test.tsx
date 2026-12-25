import { readFileSync } from "node:fs";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopy,
  CodeBlockHeader,
  type CodeBlockProps,
} from "./code-block.js";

const code = 'import { Card } from "./card";\n\nexport const size = 12;\n';

const lines = () => [...document.querySelectorAll<HTMLElement>("[data-slot=code-block-line]")];
const marks = () => lines().map((line) => line.dataset.mark ?? "");
/** What a line says to people who see it. */
const shown = (line: HTMLElement | undefined) => {
  const copy = line?.cloneNode(true) as HTMLElement;
  for (const label of copy.querySelectorAll("[data-slot=code-block-mark-label]")) label.remove();
  return copy.textContent?.replace(/\n$/, "");
};
const setup = (props: CodeBlockProps = {}) =>
  render(<CodeBlock code={code} language="tsx" {...props} />);

describe("CodeBlock", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is a figure named by its title, or by its language", async () => {
    const { container, rerender } = setup({ title: "size.ts" });
    expect(screen.getByRole("figure", { name: "size.ts" })).toHaveTextContent("size.ts");
    await expectNoA11yViolations(container);
    rerender(<CodeBlock code={code} language="tsx" />);
    expect(screen.getByRole("figure", { name: "Code, TypeScript" })).toBeInTheDocument();
    rerender(<CodeBlock code={code} language="rust" />);
    expect(screen.getByRole("figure", { name: "Code, rust" })).toBeInTheDocument();
    rerender(<CodeBlock code={code} label="How large it is" />);
    expect(screen.getByRole("figure", { name: "How large it is" })).toBeInTheDocument();
  });

  it("copies exactly what was passed", async () => {
    const user = userEvent.setup();
    setup({ lineNumbers: true, markLines: "1", title: "size.ts" });
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(await navigator.clipboard.readText()).toBe(code);
  });

  it("says so when the browser refuses, and selects the lines", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("no"));
    setup();
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Not copied"));
    expect(getSelection()?.toString()).toContain("export const size = 12;");
  });

  it("keeps every line and leaves out the one after the last break", () => {
    setup();
    expect(lines().map(shown)).toEqual([
      'import { Card } from "./card";',
      "",
      "export const size = 12;",
    ]);
    expect(document.querySelector("pre")?.textContent).toBe(code.trimEnd());
  });

  it("draws an empty line for empty code", () => {
    render(<CodeBlock />);
    expect(lines()).toHaveLength(1);
    expect(screen.getByRole("figure", { name: "Code" })).toBeInTheDocument();
  });

  it("colours the lines on a server, with the highlighter there", () => {
    const html = renderToString(<CodeBlock code={code} language="tsx" lineNumbers />);
    expect(html).toMatch(/<span class="[^"]*--code-keyword[^"]*">import<\/span>/);
    // What reaches the browser is the modules that say so. None of them brings the highlighter.
    const source = (name: string) => readFileSync(new URL(name, import.meta.url), "utf8");
    expect(source("code-block.tsx")).not.toMatch(/^["']use client/m);
    for (const name of ["code-block-parts.tsx", "code-frame.tsx", "tabs.tsx"]) {
      expect(source(name)).toMatch(/^"use client"/);
      expect(source(name)).not.toContain("highlight-code");
    }
  });

  it("numbers the lines from where they start, out of the text", () => {
    setup({ lineNumbers: true, startLine: 99 });
    const numbers = [...document.querySelectorAll<HTMLElement>("[data-slot=code-block-number]")];
    expect(numbers.map((number) => number.dataset.number)).toEqual(["99", "100", "101"]);
    for (const number of numbers) {
      expect(number).toBeEmptyDOMElement();
      expect(number).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("marks lines by their numbers and says where the marks begin and end", () => {
    const text = Array.from({ length: 9 }, (_, i) => `line ${i + 1}`).join("\n");
    const { rerender } = render(<CodeBlock code={text} markLines="3, 9-7" />);
    expect(marks()).toEqual(["", "", "neutral", "", "", "", ...Array(3).fill("neutral")]);
    expect(lines()[2]).toHaveTextContent("Marked: line 3 End of marked lines");
    expect(lines()[6]).toHaveTextContent(/^Marked: line 7$/);
    expect(lines()[8]).toHaveTextContent(/^line 9 End of marked lines$/);
    rerender(<CodeBlock code={text} markLines="21" startLine={20} markTone="added" />);
    expect(marks().indexOf("added")).toBe(1);
  });

  it("takes the colours off the lines that aren't in focus", () => {
    setup({ markLines: "3", markTone: "focus" });
    expect(lines()[0]?.querySelector("span")).toBeNull();
    expect(lines()[0]).toHaveClass("text-muted-foreground");
    expect(lines()[2]).not.toHaveClass("text-muted-foreground");
    expect(lines()[2]?.querySelector("[class*=--code-keyword]")).toHaveTextContent("export");
  });

  it("reads a diff, and colours what was changed in its own language", async () => {
    const user = userEvent.setup();
    const diff =
      "--- a/size.ts\n+++ b/size.ts\n@@ -1,2 +1,2 @@\n const a = 1;\n-let b;\n+const b = 2;";
    render(<CodeBlock code={diff} language="ts" diff />);
    expect(marks()).toEqual(["", "", "", "", "removed", "added"]);
    expect(lines().map(shown).join("\n")).toBe(diff);
    expect(lines()[5]?.querySelector("[class*=--code-inserted]")).toHaveTextContent("+");
    expect(lines()[5]?.querySelector("[class*=--code-keyword]")).toHaveTextContent("const");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(await navigator.clipboard.readText()).toBe(diff);
  });

  it("takes pieces or anything else from a highlighter of yours", () => {
    const highlight = vi.fn((text: string) => [[{ text, kind: "number" as const }]]);
    const { rerender } = render(
      <CodeBlock code="42" language="roman" highlight={highlight} lineNumbers />,
    );
    expect(highlight).toHaveBeenCalledWith("42", "roman");
    expect(lines()[0]?.querySelector("[class*=--code-number]")).toHaveTextContent("42");
    rerender(<CodeBlock code="42" highlight={(text) => <b>{text}</b>} />);
    expect(screen.getByText("42").tagName).toBe("B");
  });

  it("puts files behind tabs, and copies the one that shows", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const files = [
      { title: "size.ts", code: "export const size = 12;", language: "ts" },
      { title: "size.css", code: ".size { width: 12px }", language: "css", markLines: "1" },
    ];
    const { container } = render(<CodeBlock files={files} onValueChange={onValueChange} />);
    expect(screen.getByRole("tablist", { name: "Files" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "size.css" }));
    expect(onValueChange.mock.calls[0]?.[0]).toBe("size.css");
    const panel = screen.getByRole("tabpanel", { name: "size.css" });
    // The button in it is the next stop.
    expect(panel).toHaveAttribute("tabindex", "-1");
    await user.click(within(panel).getByRole("button", { name: "Copy code" }));
    expect(await navigator.clipboard.readText()).toBe(".size { width: 12px }");
    // The other one stays, with the place it was scrolled to.
    expect(lines()[0]).toHaveTextContent("export const size = 12;");
    await waitFor(() => expect(lines()[0]).not.toBeVisible());
    await expectNoA11yViolations(container);
  });

  it("shows the file its owner says", () => {
    const files = ["npm", "pnpm"].map((title) => ({
      title,
      code: `${title} install`,
      value: title,
    }));
    const { rerender } = render(<CodeBlock files={files} value="pnpm" />);
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("pnpm");
    rerender(<CodeBlock files={files} value="npm" />);
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(/^npm$/);
  });

  it("shows the first file when the one that showed has gone", async () => {
    const user = userEvent.setup();
    const files = ["a.ts", "b.ts", "c.ts"].map((title) => ({ title, code: `// ${title}` }));
    const { rerender } = render(<CodeBlock files={files} />);
    await user.click(screen.getByRole("tab", { name: "c.ts" }));
    rerender(<CodeBlock files={files.slice(0, 2)} />);
    await waitFor(() =>
      expect(screen.getByRole("tabpanel", { name: "a.ts" })).toHaveTextContent("// a.ts"),
    );
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("a.ts");
  });

  it("folds and wraps, in the words it is given", async () => {
    const user = userEvent.setup();
    const text = Array.from({ length: 30 }, (_, i) => `    line ${i + 1}`).join("\n");
    render(
      <CodeBlock
        code={text}
        maxLines={5}
        wrapToggle
        labels={{ showAll: (all) => `Alle ${all} Zeilen`, showLess: "Weniger", wrap: "Umbrechen" }}
      />,
    );
    const more = screen.getByRole("button", { name: "Alle 30 Zeilen" });
    await user.click(more);
    expect(more).toHaveTextContent("Weniger");
    await user.click(screen.getByRole("button", { name: "Umbrechen" }));
    expect(document.querySelector("[data-slot=code-frame]")).toHaveAttribute("data-wrap");
    expect(lines()[0]?.style.getPropertyValue("--glowyx-code-block-indent")).toBe("6ch");
  });

  it("can be put together by hand", async () => {
    const user = userEvent.setup();
    render(
      <CodeBlock label="How to start">
        <CodeBlockHeader>
          In a terminal
          <CodeBlockCopy code="npm start" label="Copy the command" />
        </CodeBlockHeader>
        <CodeBlockContent code="$ npm start" language="bash" />
      </CodeBlock>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Copy the command" }));
    expect(await navigator.clipboard.readText()).toBe("npm start");
  });

  it("goes without the button", () => {
    setup({ copy: false });
    expect(screen.queryByRole("button")).toBeNull();
  });
});
