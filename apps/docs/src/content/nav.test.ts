import { describe, expect, it } from "vitest";
import { blockDocs } from "./blocks";
import { componentDocs } from "./components";
import { nav } from "./nav";

describe("nav", () => {
  it("lists the guides first, each named like its page", () => {
    expect(nav[0]).toEqual({
      title: "Guides",
      items: [
        { title: "Getting started", href: "/docs/getting-started/" },
        { title: "Components", href: "/docs/components/" },
      ],
    });
  });

  it("lists every component page once, named like its page", () => {
    for (const doc of componentDocs) {
      const items = nav.flatMap((group) => group.items);
      expect(items.filter((item) => item.href === `/docs/components/${doc.slug}/`)).toEqual([
        { title: doc.title, href: `/docs/components/${doc.slug}/` },
      ]);
    }
    const hrefs = nav.slice(1).flatMap((group) => group.items.map((item) => item.href));
    expect(hrefs.sort()).toEqual(
      [
        ...componentDocs.map((doc) => `/docs/components/${doc.slug}/`),
        ...blockDocs.map((doc) => `/docs/blocks/${doc.slug}/`),
      ].sort(),
    );
  });

  it("lists each block page after its category's components", () => {
    const charts = nav.find((group) => group.title === "Charts and dashboard");
    expect(charts?.items.map((item) => item.title)).toEqual([
      "Line Chart",
      "Bar Chart",
      "Donut Chart",
      "Sparkline",
      "Analytics dashboard",
    ]);
    expect(charts?.items.at(-1)?.href).toBe("/docs/blocks/analytics-dashboard/");
  });

  it("groups components under the spec's category names, in the spec's order", () => {
    expect(nav.map((group) => group.title)).toEqual([
      "Guides",
      "Forms and inputs",
      "Data display",
      "Overlays and feedback",
      "Navigation and layout",
      "Text effects",
      "Background effects",
      "Charts and dashboard",
    ]);
  });
});
