// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocsPage, type DocsPageProps } from "./docs-page";
import type { NavCategory, NavPage } from "./nav";
import { PageNavLinks } from "./page-nav";
import { Tabs } from "./tabs";

const section = (id: string, title = id) => ({ id, title, content: <p>About {title}</p> });
const drawn = (html: string) => new DOMParser().parseFromString(html, "text/html");
const page = (props: Partial<DocsPageProps> = {}) =>
  drawn(
    renderToStaticMarkup(
      <DocsPage
        title="Button"
        lead="It is pressed."
        sections={[section("usage", "Usage"), section("props", "Props")]}
        {...props}
      />,
    ),
  );

describe("DocsPage", () => {
  it("links to its sections in their order", () => {
    const document = page();
    expect([...document.querySelectorAll("h1")].map((h) => h.textContent)).toEqual(["Button"]);
    const links = [...document.querySelectorAll("nav a")];
    const headings = [...document.querySelectorAll("h2")];
    expect(links.map((a) => [a.getAttribute("href"), a.textContent])).toEqual(
      headings.map((h) => [`#${h.id}`, h.textContent]),
    );
  });

  it("puts what is wide between the links and the sections, and the foot last", () => {
    const text = page({ wide: <p>On show</p>, foot: <p>Foot</p>, facts: "2 kB" }).body.textContent;
    const order = [
      "Button",
      "It is pressed.",
      "2 kB",
      "On this page",
      "On show",
      "About Usage",
      "About Props",
      "Foot",
    ];
    const places = order.map((part) => text.indexOf(part));
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places).not.toContain(-1);
  });

  it("has no links to a single section", () => {
    expect(page({ sections: [section("usage")] }).querySelector("nav")).toBeNull();
    expect(page({ sections: [] }).querySelector("nav")).toBeNull();
  });

  it("stops at two sections with one address", () => {
    expect(() => page({ sections: [section("props"), section("props")] })).toThrow(
      'Two sections "props"',
    );
  });
});

describe("Previous and Next", () => {
  const guides: NavPage[] = [
    ["getting-started/", "Getting started"],
    ["vite/", "Vite"],
  ];
  const categories: NavCategory[] = [
    {
      id: "charts",
      title: "Charts",
      all: ["categories/charts/", "All 2 charts"],
      pages: [
        ["components/line/", "Line"],
        ["components/pie/", "Pie"],
      ],
    },
    {
      id: "ai",
      title: "Chat and AI",
      all: ["categories/ai/", "Chat"],
      pages: [["components/chat/", "Chat"]],
    },
  ];
  const at = (pathname: string) => {
    const links = drawn(
      renderToStaticMarkup(
        <PageNavLinks guides={guides} categories={categories} pathname={pathname} />,
      ),
    ).querySelectorAll("a");
    return [...links].map((a) => a.textContent);
  };

  it("stay within a category, and within the guides", () => {
    expect(at("/docs/getting-started/")).toEqual(["NextVite"]);
    expect(at("/docs/components/line/")).toEqual(["NextPie"]);
    expect(at("/docs/components/pie/")).toEqual(["PreviousLine"]);
    expect(at("/docs/components/pie")).toEqual(["PreviousLine"]);
  });

  it("aren't there for a page alone, or one that no list has", () => {
    expect(at("/docs/components/chat/")).toEqual([]);
    expect(at("/docs/components/")).toEqual([]);
  });
});

describe("Tabs", () => {
  it("have every panel in the HTML, and leave it to the stylesheet to show them without script", () => {
    const items = ["Package", "CLI"].map((title) => ({ title, content: `With ${title}` }));
    const panels = drawn(
      renderToStaticMarkup(<Tabs label="Installation" items={items} />),
    ).querySelectorAll('[role="tabpanel"]');
    expect([...panels].map((panel) => panel.textContent)).toEqual(["With Package", "With CLI"]);
    expect([...panels].map((panel) => panel.hasAttribute("inert"))).toEqual([false, false]);
    expect([...panels].map((panel) => panel.hasAttribute("hidden"))).toEqual([false, true]);
  });
});
