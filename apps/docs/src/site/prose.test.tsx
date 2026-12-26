import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PropsTable } from "./props-table";
import { InlineCode, SubHeading, TextLink, TextWithCode } from "./prose";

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

describe("InlineCode", () => {
  const classes = (...children: ReactNode[]) =>
    renderToStaticMarkup(createElement(InlineCode, null, ...children));

  it("keeps short code whole, on a phone only the shortest, and never as a box of its own", () => {
    expect(classes("--primary")).toMatch(/[" ]whitespace-nowrap/);
    expect(classes("x".repeat(14))).toMatch(/[" ]sm:whitespace-nowrap/);
    expect(classes("x".repeat(24))).toMatch(/[" ]sm:whitespace-nowrap/);
    expect(classes("x".repeat(25))).not.toContain("whitespace-nowrap");
    // A full stop behind such a box begins the next line.
    expect(classes("--primary") + classes("x".repeat(25))).not.toContain("inline-block");
  });

  it("measures all of its text together, and takes anything else for long", () => {
    expect(classes("@/components/ui/", "dialog")).toContain("nowrap");
    expect(classes("@/components/ui/", "alert-dialog")).not.toContain("nowrap");
    expect(classes(<b key="b">x</b>)).not.toContain("nowrap");
  });
});

describe("SubHeading", () => {
  it("can be linked to", () => {
    const html = renderToStaticMarkup(<SubHeading id="versions">Versions</SubHeading>);
    expect(html).toContain('<h3 id="versions"');
  });
});

describe("TextLink", () => {
  it("has the look of a link in text (app/styles/page.css), and the caller's classes after it", () => {
    const html = renderToStaticMarkup(
      <TextLink href="/docs/components/card/" className="rounded-lg">
        Card
      </TextLink>,
    );
    expect(html).toContain(">Card</a>");
    expect(classesOf(html)).toEqual(["prose-link", "rounded-lg"]);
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
