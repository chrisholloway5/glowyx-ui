import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Prose, ProseSkip } from "./prose.js";

const root = () => document.querySelector<HTMLElement>("[data-prose]");
const classes = () => [...(root()?.classList ?? [])];

afterEach(() => vi.restoreAllMocks());

it("draws what is in it, changed in nothing", async () => {
  const { container } = render(
    <Prose>
      <h2 id="low">Low water</h2>
      <p>
        Leave <a href="#low">before it</a>.
      </p>
    </Prose>,
  );
  expect(root()?.innerHTML).toBe(
    '<h2 id="low">Low water</h2><p>Leave <a href="#low">before it</a>.</p>',
  );
  expect(root()).toHaveAttribute("data-slot", "prose");
  expect(root()).toHaveAttribute("data-size", "md");
  await expectNoA11yViolations(container);
});

it("is another element with `render`, and hands on the ref, a class and what else it gets", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Prose ref={ref} render={<article />} className="max-w-none" lang="de" aria-label="Tides">
      <p>Niedrigwasser</p>
    </Prose>,
  );
  const article = screen.getByRole("article", { name: "Tides" });
  expect(ref.current).toBe(article);
  expect(article).toHaveAttribute("lang", "de");
  expect(article).toHaveClass("max-w-none");
  expect(article.className).not.toContain("65ch");
});

it("leaves components and all that is in them out of every rule", () => {
  render(<Prose numbered divider="ornament" />);
  const reaching = classes().filter((name) => name.includes("&"));
  expect(reaching.length).toBeGreaterThan(100);
  // What stands right in the text gets room, whatever it is.
  const own = reaching.filter(
    (name) => !/_\[data-slot\]:not\(\[data-(prose|slot\$=heading)\]\)_\*/.test(name),
  );
  expect(own).toEqual([
    "[:where(&)>:not(br):where(:is(div,section,aside,img,video,audio,iframe,[data-slot]):not(:first-child))]:mt-(--glowyx-prose-gap)",
    "[:where(&)>:not(br_br):where([data-slot$=heading]:not(:first-child))]:mt-[calc(var(--glowyx-prose-gap)*1.6)]",
  ]);
  // A rule that asks for a word in a class would find the names of these rules.
  expect(classes().filter((name) => name.includes("[class"))).toEqual([
    expect.stringMatching(
      /^\[:is\(p,li,sup\)>a:not\(br\):where\(&_:is\(sup>\*,\[class\*=footnote\]\)/,
    ),
  ]);
});

describe("its looks", () => {
  it("come from the props", () => {
    const { rerender } = render(<Prose />);
    expect(root()).toHaveClass(
      "max-w-[var(--glowyx-width-prose,65ch)]",
      "[--glowyx-prose-gap:var(--glowyx-prose-flow,1.15em)]",
      "[--glowyx-prose-rule:1px]",
      "[hyphens:var(--glowyx-text-hyphens,manual)]",
    );
    expect(root()).not.toHaveAttribute("data-numbered");
    expect(root()?.className).not.toContain("counter");

    rerender(
      <Prose size="sm" spacing="tight" measure="none" headings="inherit" divider="space" hyphens />,
    );
    expect(root()).toHaveAttribute("data-size", "sm");
    expect(root()).toHaveClass(
      "[--glowyx-prose-gap:calc(var(--glowyx-prose-flow,1.15em)*0.65)]",
      "[--glowyx-prose-face:initial]",
      "[--glowyx-prose-rule:0px]",
      "hyphens-auto",
    );
    expect(root()?.className).not.toContain("max-w-[");

    rerender(<Prose size="lg" spacing="roomy" measure="narrow" numbered hyphens={false} />);
    expect(root()).toHaveClass("max-w-[45ch]", "hyphens-manual", "[counter-reset:glowyx-prose-2]");
    expect(root()).toHaveAttribute("data-numbered", "");
  });

  it("three dots need rules of their own, which the others do without", () => {
    const { rerender } = render(<Prose divider="ornament" />);
    expect(root()).toHaveClass("[--glowyx-prose-sign:'•••']");
    const dots = classes().length;
    rerender(<Prose />);
    expect(root()).toHaveClass("[--glowyx-prose-sign:none]");
    expect(classes().length).toBeLessThan(dots);
  });
});

describe("a text that is HTML already", () => {
  const html = '<p>From <a href="/van">Monday</a></p><script>window.seen = true</script>';

  it("draws nothing until it is trusted, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container, rerender } = render(<Prose html={html} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Prose html={`${html}!`} />);
    expect(container).toBeEmptyDOMElement();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/`html` without `trusted`/));
  });

  it("stands in place of the children once it is", () => {
    const warn = vi.spyOn(console, "warn");
    render(
      <Prose html={html} trusted>
        <p>Not this</p>
      </Prose>,
    );
    expect(screen.getByRole("link", { name: "Monday" })).toHaveAttribute("href", "/van");
    expect(screen.queryByText("Not this")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("may be empty", () => {
    render(<Prose html="" trusted />);
    expect(root()).toBeEmptyDOMElement();
  });

  it("isn't needed for children, which React writes as text", () => {
    render(<Prose trusted={false}>{"<b>No</b>"}</Prose>);
    expect(root()?.textContent).toBe("<b>No</b>");
  });
});

it("renders on a server, with nothing for the browser to do", () => {
  const html = renderToStaticMarkup(<Prose html="<p>Low</p>" trusted />);
  expect(html).toMatch(/^<div [^>]*data-slot="prose"/);
  expect(html).toMatch(/><p>Low<\/p><\/div>$/);
});

it("Skip is a part that takes no rules", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Prose>
      <ProseSkip ref={ref} render={<nav aria-label="Counts" />} className="flex">
        <a href="#all">All counts</a>
      </ProseSkip>
    </Prose>,
  );
  const skip = screen.getByRole("navigation", { name: "Counts" });
  expect(ref.current).toBe(skip);
  expect(skip).toHaveAttribute("data-slot", "prose-skip");
  expect(skip.className).toBe("flex");
});
