// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { doors, guides, nav } from "../generated/nav";
import { NavGroups } from "./nav-groups";

/** next/link keeps the slash at the end of an address, as next.config.ts asks for. */
vi.hoisted(() => {
  process.env.__NEXT_TRAILING_SLASH = "true";
});

const lists = { guides, doors, categories: nav };
const at = (pathname: string) => <NavGroups {...lists} pathname={pathname} />;
const group = (name: string) =>
  screen.getByRole("button", { name: new RegExp(`^${name}( [\\d,]+)?$`) });
const isOpen = (name: string) => group(name).getAttribute("aria-expanded") === "true";
const current = () => document.querySelectorAll("[aria-current=page]");

afterEach(cleanup);

describe("NavGroups", () => {
  it("opens the group of the page, marks the page once, and begins the group with all its pieces", () => {
    render(at("/docs/components/line-chart/"));
    expect(screen.getAllByRole("button", { expanded: true })).toEqual([group("Charts")]);
    expect([...current()].map((link) => link.textContent)).toEqual(["Line Chart"]);
    const links = [...(current()[0]?.closest("ul")?.querySelectorAll("a") ?? [])];
    expect(links[0]?.getAttribute("href")).toBe("/docs/categories/charts/");
  });

  it("keeps the other groups out of the page, however many pieces there are", () => {
    const html = renderToStaticMarkup(at("/docs/components/"));
    expect(html).not.toContain("/docs/components/line-chart/");
    // Without script a closed group still leads to its pieces.
    const page = new DOMParser().parseFromString(html, "text/html");
    const spare = [...page.querySelectorAll("noscript")].map(({ innerHTML }) => innerHTML).join();
    for (const { all } of nav) expect(spare).toContain(`/docs/${all[0]}`);
    for (const [path] of guides) expect(spare).toContain(`/docs/${path}`);
  });

  it("leaves a group as somebody put it, until they go to a page inside it", () => {
    const { rerender } = render(at("/docs/components/line-chart/"));
    fireEvent.click(group("Overlays"));
    fireEvent.click(group("Charts"));
    expect([isOpen("Overlays"), isOpen("Charts")]).toEqual([true, false]);
    rerender(at("/docs/components/button/"));
    expect([isOpen("Overlays"), isOpen("Charts")]).toEqual([true, false]);
    rerender(at("/docs/components/sparkline/"));
    expect(isOpen("Charts")).toBe(true);
    expect(current()).toHaveLength(1);
  });

  it("marks the link that leads to all of a kind on the page of one", () => {
    render(at("/docs/fonts/font-lora/"));
    const marked = [...document.querySelectorAll("[aria-current]")];
    expect(marked.map((link) => link.getAttribute("href"))).toEqual(["/docs/fonts/"]);
    expect(marked[0]?.getAttribute("aria-current")).toBe("true");
    cleanup();
    render(at("/docs/components/button/"));
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("leads to the changelog, which stands beside the docs, and marks it on the page of a version", () => {
    render(at("/changelog/0-2-0/"));
    const marked = [...document.querySelectorAll("[aria-current]")];
    expect(marked.map((link) => link.getAttribute("href"))).toEqual(["/changelog/"]);
    expect(marked[0]?.getAttribute("aria-current")).toBe("true");
    cleanup();
    render(at("/changelog/"));
    expect([...current()].map((link) => link.textContent)).toEqual(["Changelog"]);
  });

  it("says how many there are of each kind", () => {
    render(at("/docs/"));
    for (const [path, title, count] of doors) {
      const link = document.querySelector(`a[href="/docs/${path}"]`);
      expect(link?.textContent).toBe(`${title} ${count.toLocaleString("en")}`);
    }
  });
});
