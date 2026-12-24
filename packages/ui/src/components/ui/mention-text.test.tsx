import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { formatMention, type Mention, MentionText, parseMentions } from "./mention-text.js";

const ada: Mention = { trigger: "@", id: "user:12", label: "Ada" };

describe("formatMention and parseMentions", () => {
  it("writes the stored form, and splits a text into its parts", () => {
    expect(formatMention(ada)).toBe("@[Ada](user:12)");
    expect(parseMentions("Thanks @[Ada](user:12), see #[Launch](topic:3).")).toEqual([
      "Thanks ",
      ada,
      ", see ",
      { trigger: "#", id: "topic:3", label: "Launch" },
      ".",
    ]);
    expect(parseMentions("")).toEqual([]);
    expect(parseMentions("No one")).toEqual(["No one"]);
  });

  it.each([
    ["brackets", { ...ada, label: "Ada [Ops] ]([" }],
    ["backslashes", { ...ada, label: "Ada\\", id: "team\\12" }],
    ["parentheses in the id", { ...ada, id: "user(12)" }],
    ["a name with a mention in it", { ...ada, label: "@[Bo](user:1)" }],
    ["other scripts and a line break", { ...ada, label: "علي\n山田 😀" }],
    ["an empty name", { ...ada, label: "" }],
  ])("reads back what was written: %s", (_, mention) => {
    expect(parseMentions(`x ${formatMention(mention)}${formatMention(ada)} y`)).toEqual([
      "x ",
      mention,
      ada,
      " y",
    ]);
  });

  it.each([
    "@[Ada]",
    "@[Ada](",
    "@[Ada](user:12",
    "@[Ada]()",
    "@Ada](user:12)",
    "![A picture](https://example.com/a.png)",
    "[A link](https://example.com)",
    "ada@example.com",
  ])("leaves %s as text", (text) => {
    expect(parseMentions(text)).toEqual([text]);
  });

  it("finds a whole mention after a damaged one", () => {
    expect(parseMentions("@[Ad @[Ada](user:12)")).toEqual(["@[Ad ", ada]);
  });

  it("takes other signs", () => {
    const field = { trigger: "{", id: "field:first", label: "First name" };
    const text = `Dear ${formatMention(field)}, ${formatMention(ada)}`;
    expect(parseMentions(text, { triggers: ["{"] })).toEqual(["Dear ", field, ", @[Ada](user:12)"]);
    expect(parseMentions(text, { triggers: [] })).toEqual([text]);
  });

  it("isn't slowed down by a text made to do so", () => {
    const start = performance.now();
    parseMentions("@[".repeat(50_000));
    parseMentions("@[a](b".repeat(30_000));
    parseMentions("@[\\".repeat(30_000));
    expect(performance.now() - start).toBeLessThan(400);
  });
});

describe("MentionText", () => {
  it("shows the names, and keeps the text around them", async () => {
    const ref = createRef<HTMLParagraphElement>();
    const { container } = render(
      <MentionText ref={ref} value={"Hi @[Ada](user:12),\nready?"} className="mt-2" />,
    );
    expect(ref.current?.textContent).toBe("Hi @Ada,\nready?");
    expect(ref.current).toHaveClass("mt-2", "whitespace-pre-wrap");
    expect(screen.getByText("@Ada")).toHaveAttribute("data-slot", "mention-text-mention");
    await expectNoA11yViolations(container);
  });

  it("shows markup and damaged mentions as they were typed", () => {
    const value = '<img src=x onerror="alert(1)"> **bold** @[Ada](user:12';
    const { container } = render(<MentionText value={value} />);
    expect(container.textContent).toBe(value);
    expect(container.querySelector("img")).toBeNull();
  });

  it("draws nothing for an empty text", () => {
    const { container } = render(<MentionText value="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("draws a mention your way, and leaves the others", () => {
    render(
      <MentionText
        value="@[Ada](user:12) in #[Launch](topic:3)"
        renderMention={({ trigger, id }) =>
          trigger === "@" ? <a href={`/people/${id}`}>@Ada King</a> : undefined
        }
      />,
    );
    expect(screen.getByRole("link", { name: "@Ada King" })).toHaveAttribute(
      "href",
      "/people/user:12",
    );
    expect(screen.getByText("#Launch")).toBeInTheDocument();
  });

  it("draws on a server, as another element too, and has no client code", () => {
    expect(
      renderToStaticMarkup(<MentionText value="@[Ada](user:12)" render={<blockquote />} />),
    ).toMatch(/^<blockquote.*>@Ada<\/span><\/blockquote>$/);
    const source = readFileSync(`${import.meta.dirname}/mention-text.tsx`, "utf8");
    expect(source).not.toMatch(/^"use client"/);
  });
});
