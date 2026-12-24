import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PropsTable } from "./props-table";
import { TextLink, TextWithCode } from "./prose";

const classesOf = (html: string) =>
  (html.match(/<a [^>]*class="([^"]*)"/)?.[1] ?? "").split(" ").sort();

describe("TextWithCode", () => {
  it("shows what is between backticks as code, and the rest as it is", () => {
    const html = renderToStaticMarkup(
      <TextWithCode>{"Pass `size`, or `render={<a />}`, not `size`."}</TextWithCode>,
    );
    expect(html.replace(/<code [^>]*>/g, "<code>")).toBe(
      "Pass <code>size</code>, or <code>render={&lt;a /&gt;}</code>, not <code>size</code>.",
    );
  });
});

describe("TextLink", () => {
  it("is an underlined link with a focus ring, and merges a class name last", () => {
    const html = renderToStaticMarkup(
      <TextLink href="/docs/components/card/" className="rounded-lg">
        Card
      </TextLink>,
    );
    expect(html).toContain(">Card</a>");
    const classes = classesOf(html);
    expect(classes).toContain("underline");
    expect(classes).toContain("focus-visible:ring-[3px]");
    expect(classes).toContain("rounded-lg");
    expect(classes).not.toContain("rounded-sm");
  });

  it("is the props table's link too, in the foreground colour", () => {
    const html = renderToStaticMarkup(
      <PropsTable
        table={{
          component: "Card",
          rows: {},
          inherits: { text: "More in", label: "Base UI", href: "https://base-ui.com/" },
        }}
      />,
    );
    const plain = renderToStaticMarkup(<TextLink href="/">x</TextLink>);
    expect(html).toContain('href="https://base-ui.com/"');
    expect(classesOf(html)).toEqual([...classesOf(plain), "text-foreground"].sort());
  });
});
