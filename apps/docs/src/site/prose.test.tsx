import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PropsTable } from "./props-table";
import { TextLink } from "./prose";

const classesOf = (html: string) =>
  (html.match(/<a [^>]*class="([^"]*)"/)?.[1] ?? "").split(" ").sort();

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
