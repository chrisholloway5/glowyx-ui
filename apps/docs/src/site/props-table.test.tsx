import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { betweenTags } from "../../../../scripts/docs/html.ts";
import { KeyboardTable, PropsTable } from "./props-table";

/** The text of each kbd in the first cell of a one-row keyboard table. */
function keysOf(keys: string): string[] {
  const html = renderToStaticMarkup(<KeyboardTable keys={[{ keys, action: "Does something." }]} />);
  return [...html.matchAll(/<kbd[^>]*>(.*?)<\/kbd>/g)].map((match) => match[1] ?? "");
}

describe("KeyboardTable", () => {
  it("gives each key of a phrase its own kbd", () => {
    expect(keysOf("Arrow Right and Arrow Left")).toEqual(["Arrow Right", "Arrow Left"]);
    expect(keysOf("Arrow Up and Arrow Down")).toEqual(["Arrow Up", "Arrow Down"]);
    expect(keysOf("Page Up, Page Down")).toEqual(["Page Up", "Page Down"]);
    expect(keysOf("Enter, Space or Arrow Down")).toEqual(["Enter", "Space", "Arrow Down"]);
    expect(keysOf("Shift + Arrow Up or Arrow Down")).toEqual(["Shift", "Arrow Up", "Arrow Down"]);
    expect(keysOf("Tab")).toEqual(["Tab"]);
  });

  it("leaves words as words", () => {
    expect(keysOf("Typing")).toEqual([]);
    expect(keysOf("Arrow keys")).toEqual([]);
    expect(keysOf("Page Up, Page Down or Shift + Arrow keys")).toEqual([
      "Page Up",
      "Page Down",
      "Shift",
    ]);
  });

  it("keeps the joining words as plain text between the keys", () => {
    const html = renderToStaticMarkup(
      <KeyboardTable keys={[{ keys: "Page Up, Page Down", action: "Scrolls." }]} />,
    );
    expect(html.replace(/<[^>]*>/g, "|")).toContain("Page Up|, |Page Down");
  });
});

describe("PropsTable", () => {
  const rows = {
    size: { type: "string", default: '"md"', description: "How big." },
    render: { type: "ReactElement", description: "Another element." },
    label: { type: "string", required: true as const, description: "Its name." },
  };
  const read = (tryIt?: Record<string, string>) =>
    [
      ...renderToStaticMarkup(
        <PropsTable table={{ component: "Card", rows }} {...(tryIt && { tryIt })} />,
      ).matchAll(/<tr role="row">(<th role="rowheader".*?)<\/tr>/g),
    ].map(([, row = ""]) =>
      row
        .split(/<\/t[hd]>/)
        .map(betweenTags)
        .slice(0, 4),
    );

  it("puts what is required first, and says nothing where there is no default", () => {
    expect(read()).toEqual([
      ["label", "string", "Required", "Its name."],
      ["size", "string", "&quot;md&quot;", "How big."],
      ["render", "ReactElement", "", "Another element."],
    ]);
  });

  it("leads from a prop to its control", () => {
    expect(read({ size: "control-Card-size" })[1]?.[3]).toBe("How big.Try it: size");
  });

  // Safari before 17 drops the roles of a table that CSS doesn't lay out as one, as on a phone.
  it("says the role of every part of the table", () => {
    const html = renderToStaticMarkup(
      <PropsTable
        table={{ component: "Card", rows: { size: { type: "string", description: "How big." } } }}
      />,
    );
    const parts = [...html.matchAll(/<(table|thead|tbody|tr|th|td)\b([^>]*)>/g)].map(
      ([, tag, attributes]) => `${tag} ${attributes?.match(/ role="(\w+)"/)?.[1]}`,
    );
    expect(parts).toEqual([
      "table table",
      "thead rowgroup",
      "tr row",
      ...Array(4).fill("th columnheader"),
      "tbody rowgroup",
      "tr row",
      "th rowheader",
      ...Array(3).fill("td cell"),
    ]);
  });
});

it("shows what an entry has between backticks as code, wherever it says it", () => {
  const html = [
    <PropsTable
      key="props"
      table={{
        component: "Pan",
        rows: { at: { type: "string", description: "A place, such as `50%`." } },
        inherits: { text: "Also takes `render` of", label: "div", href: "https://example.com/" },
      }}
    />,
    <KeyboardTable key="keys" keys={[{ keys: "Tab", action: "With `loop`, begins again." }]} />,
  ].map((element) => renderToStaticMarkup(element).replaceAll(/<code [^>]*>/g, "<code>"));
  expect(html[0]).toContain("A place, such as <code>50%</code>.");
  expect(html[0]).toContain("Also takes <code>render</code> of");
  expect(html[1]).toContain("With <code>loop</code>, begins again.");
});
