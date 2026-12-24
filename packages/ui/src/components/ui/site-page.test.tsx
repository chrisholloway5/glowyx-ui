import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { definePageLook } from "../../lib/page-look.js";
import { SitePage, SitePageMain, type SitePageProps } from "./site-page.js";

const night = definePageLook({
  name: "night",
  light: { primary: "oklch(0.45 0.12 40)" },
  dark: { primary: "oklch(0.78 0.1 55)" },
});

function Page(props: SitePageProps) {
  return (
    <SitePage {...props}>
      <header>
        <a href="/prices">Prices</a>
      </header>
      <SitePageMain>
        <h1>Repairs in Brindlemoor</h1>
        <a href="/book">Book a visit</a>
      </SitePageMain>
      <footer>Open from Tuesday to Saturday</footer>
    </SitePage>
  );
}

const css = (container: ParentNode = document) =>
  [...container.querySelectorAll("style")].map((style) => style.textContent).join("\n");

describe("SitePage", () => {
  it("has a banner, one main and a contentinfo", async () => {
    const { container } = render(<Page look={night} />);
    for (const role of ["banner", "main", "contentinfo"]) {
      expect(screen.getAllByRole(role)).toHaveLength(1);
    }
    await expectNoA11yViolations(container);
  });

  it("begins with a skip link that brings the focus into main", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.tab();
    expect(document.activeElement?.textContent).toBe("Skip to content");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("main")).toBe(document.activeElement);
    await user.tab();
    expect(document.activeElement?.textContent).toBe("Book a visit");
    expect(screen.getByRole("main").hasAttribute("tabindex")).toBe(false);
  });

  it("takes other skip links, several and none", () => {
    const { rerender } = render(<Page skipLinks={[{ href: "#main", label: "Zum Inhalt" }]} />);
    expect(screen.getByRole("link", { name: "Zum Inhalt" }).getAttribute("href")).toBe("#main");
    const two = [
      { href: "#main", label: "Zum Inhalt" },
      { href: "#suche", label: "Zur Suche" },
    ];
    rerender(<Page skipLinks={two} skipLinksLabel="Sprungmarken" />);
    expect(screen.getByRole("navigation", { name: "Sprungmarken" })).toBeDefined();
    rerender(<Page skipLinks={[]} />);
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("writes the room for the bars and the look for the document, and takes them away", () => {
    const { unmount } = render(<Page look={night} headerHeight="3.5rem" barHeight="5rem" />);
    expect(css()).toContain(":root{--glowyx-inset-top:3.5rem;--glowyx-inset-bottom:5rem;");
    expect(css()).toMatch(/no-preference\)\{:root\{scroll-behavior:smooth/);
    expect(css()).toContain(":root:not(.wireframe)");
    unmount();
    expect(css()).toBe("");
  });

  it("keeps both to the frame with the scope element", () => {
    const { container } = render(
      <Page look={night} scope="element" headerHeight="calc(3rem + 1px)" />,
    );
    expect(css()).not.toContain(":root");
    const frame = container.querySelector("[data-slot=site-page]");
    for (const rule of ["--glowyx-inset-top:", "--primary:oklch(0.45"]) {
      const selector = css()
        .split("\n")
        .find((line) => line.includes(rule))
        ?.split("{")[0];
      expect(frame?.matches(selector ?? "")).toBe(true);
    }
  });

  it("refuses a height that would end the style element", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Page headerHeight="4rem}</style>" />)).toThrow(/headerHeight can't be/);
    vi.restoreAllMocks();
  });

  it("gives its nonce to each style element", () => {
    const html = renderToString(<Page look={night} nonce="abc" />);
    expect(html.match(/<style[^>]*nonce="abc"/g)).toHaveLength(2);
  });

  it("passes on props, className and ref, and renders main as another element", () => {
    const frame = createRef<HTMLElement>();
    const main = createRef<HTMLElement>();
    render(
      <SitePage ref={frame} className="min-h-0" title="Site">
        <SitePageMain ref={main} render={<div />} className="py-8" />
      </SitePage>,
    );
    expect(frame.current?.title).toBe("Site");
    expect(frame.current?.className).toMatch(/min-h-0$/);
    expect(frame.current?.className).not.toContain("min-h-svh");
    expect([main.current?.tagName, main.current?.id]).toEqual(["DIV", "main"]);
    expect(screen.queryByRole("main")).toBeNull();
  });
});
