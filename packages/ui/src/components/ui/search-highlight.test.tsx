import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Mark, SearchHighlight, type SearchHighlightProps } from "./search-highlight.js";

function draw(props: SearchHighlightProps) {
  const { container } = render(<SearchHighlight {...props} />);
  const root = container.firstElementChild as HTMLElement;
  return {
    root,
    text: root.textContent,
    marks: [...root.querySelectorAll("mark")].map((mark) => mark.textContent),
  };
}

const story =
  "The first harbour was built of oak. A storm took it in the winter of 1821, and the second one, of " +
  "granite from the island, has stood ever since. Boats still leave from it for the island each morning.";

describe("SearchHighlight", () => {
  it("marks each word, in any case and with accents or without", () => {
    const { root, text, marks } = draw({ query: "cafe paris", children: "A Café in Paris" });
    expect(text).toBe("A Café in Paris");
    expect(marks).toEqual(["Café", "Paris"]);
    expect(root.tagName).toBe("SPAN");
    expect(root).toHaveAttribute("data-slot", "search-highlight");
  });

  it("goes on in a page that a browser has translated", () => {
    const { container, rerender } = render(<SearchHighlight query="e">Rye bread</SearchHighlight>);
    const translate = () => {
      const texts = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      const all: Node[] = [];
      while (texts.nextNode()) all.push(texts.currentNode);
      for (const text of all) {
        const font = document.createElement("font");
        text.parentNode?.replaceChild(font, text);
        font.append("traduit");
      }
    };
    for (const [query, text] of [
      ["r", "Rye bread"],
      ["zebra", "Rye bread"],
      ["r", "Rye bread"],
      ["r", "Rye rolls"],
    ] as const) {
      translate();
      rerender(<SearchHighlight query={query}>{text}</SearchHighlight>);
      expect(container.textContent).toBe(text);
    }
  });

  it("takes a list as phrases, and signs as they are", () => {
    expect(draw({ query: ["in paris"], children: "A café in  Paris" }).marks).toEqual([
      "in  Paris",
    ]);
    expect(draw({ query: "(", children: "f(x) + 1" }).marks).toEqual(["("]);
    expect(draw({ query: "+ .*", children: "f(x) + 1" }).marks).toEqual(["+"]);
  });

  it("hands its rules on to the search", () => {
    expect(draw({ query: "art", wholeWords: true, children: "art party" }).marks).toEqual(["art"]);
    expect(draw({ query: "Art", matchCase: true, children: "art Art" }).marks).toEqual(["Art"]);
    expect(draw({ query: "e", matchAccents: true, children: "é e" }).marks).toEqual(["e"]);
  });

  it("shows tags in the text as they are written", () => {
    const { root, text } = draw({ query: "bold", children: "<b>bold</b><img src=x onerror=y>" });
    expect(text).toBe("<b>bold</b><img src=x onerror=y>");
    expect(root.querySelector("b, img")).toBeNull();
  });

  it.each(["", "  ", undefined, []])("leaves the text in one piece for the query %j", (query) => {
    const { root, text } = draw({ query, children: "Bread" });
    expect(text).toBe("Bread");
    expect(root.childNodes).toHaveLength(1);
    expect(root.firstChild?.nodeType).toBe(Node.TEXT_NODE);
  });

  it("marks what a server has found, however untidy its places are", () => {
    const { text, marks } = draw({
      query: "never looked for",
      ranges: [
        { start: 9, end: 99 },
        { start: 0, end: 3 },
        { start: 2, end: 5 },
        { start: 6, end: 6 },
        { start: Number.NaN, end: 2 },
        { start: -4, end: -1 },
      ],
      children: "Rye bread",
    });
    expect(text).toBe("Rye bread");
    expect(marks).toEqual(["Rye b"]);
    expect(draw({ ranges: [], query: "rye", children: "Rye" }).marks).toEqual([]);
  });

  it("takes the pieces that JSX makes of a text and a number", () => {
    const { text, marks } = draw({ query: "12", children: ["Tram ", 12] });
    expect(text).toBe("Tram 12");
    expect(marks).toEqual(["12"]);
  });

  describe("excerpt", () => {
    it("shows the place around the first mark, and cuts between words", () => {
      const { text, marks } = draw({ query: "granite", excerpt: 60, children: story });
      expect(marks).toEqual(["granite"]);
      expect(text).toMatch(/^….+…$/);
      const inside = text?.slice(1, -1) ?? "";
      expect(inside.length).toBeLessThanOrEqual(60);
      expect(inside.length).toBeGreaterThan(35);
      expect(` ${story} `).toContain(` ${inside} `);
    });

    it("begins at the beginning without a mark, or with one near it", () => {
      expect(draw({ query: "zebra", excerpt: 20, children: story }).text).toBe(
        "The first harbour…",
      );
      expect(draw({ query: "first", excerpt: 40, children: story }).text).toMatch(/^The first/);
    });

    it("fills up from before when the mark stands near the end", () => {
      const { text } = draw({ query: "morning", excerpt: 60, children: story });
      expect(text).toMatch(/^….+morning\.$/);
      expect(text?.length).toBeGreaterThan(45);
    });

    it("leaves a short text whole, and never cuts the mark", () => {
      expect(draw({ query: "rye", excerpt: 60, children: "Rye bread" }).text).toBe("Rye bread");
      const long = draw({ query: ["storm took it in"], excerpt: 3, children: story });
      expect(long.marks).toEqual(["storm took it in"]);
    });

    it.each([0, -5, Number.NaN])("has room for one character at least: %d", (excerpt) => {
      expect(draw({ query: "oak", excerpt, children: story }).marks).toEqual(["oak"]);
    });

    it("cuts a text without spaces, and no sign in two", () => {
      const family = "👩‍👩‍👧";
      const { text } = draw({
        query: "x",
        excerpt: 21,
        children: `${family.repeat(9)}x${family.repeat(9)}`,
      });
      const parts = [...new Intl.Segmenter().segment(text ?? "")].map(({ segment }) => segment);
      expect(new Set(parts)).toEqual(new Set(["…", family, "x"]));
    });
  });

  it("passes its look to the marks, and its other props to the text", () => {
    const ref = createRef<HTMLElement>();
    render(
      <SearchHighlight
        ref={ref}
        render={<p />}
        className="text-sm"
        query="rye"
        tone="brand"
        variant="underline"
      >
        Rye
      </SearchHighlight>,
    );
    expect(ref.current?.tagName).toBe("P");
    expect(ref.current).toHaveClass("text-sm");
    const mark = screen.getByText("Rye");
    expect(mark).toHaveAttribute("data-tone", "brand");
    expect(mark).toHaveAttribute("data-variant", "underline");
  });

  it("renders on a server", () => {
    const html = renderToStaticMarkup(<SearchHighlight query="e">Rye</SearchHighlight>);
    expect(html).toMatch(
      /^<span data-slot="search-highlight"[^>]*><span data-slot="search-highlight-text">Ry<mark [^>]+>e<\/mark><\/span><\/span>$/,
    );
  });
});

describe("Mark", () => {
  it("is a mark element, with the caller's classes last", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Mark ref={ref} tone="error" className="rounded-none">
        overdue
      </Mark>,
    );
    const mark = screen.getByText("overdue");
    expect(mark).toBe(ref.current);
    expect(mark.tagName).toBe("MARK");
    expect(mark).toHaveClass("rounded-none");
    expect(mark).not.toHaveClass("rounded-[2px]");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <p>
        Paid, <Mark>due today</Mark> and <Mark variant="bold">overdue</Mark>
      </p>,
    );
    await expectNoA11yViolations(container);
  });
});
