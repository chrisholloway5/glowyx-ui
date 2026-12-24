import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createElement, createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import {
  BreadcrumbsMenu,
  BreadcrumbsTrail,
  type BreadcrumbsTrailProps,
} from "./breadcrumbs-menu.js";

const pages = ["Home", "Files", "Museum", "Spring", "Photographs", "Opening night"];
const trail = (count = pages.length) =>
  pages.slice(0, count).map((label) => ({ label, href: `/${label.toLowerCase()}/` }));

/** jsdom lays nothing out, but gives back a width that is set: 50px for each entry and for the button. */
function Row({ width, ...props }: Partial<BreadcrumbsTrailProps> & { width: number }) {
  return (
    <>
      <style>{`[data-slot=breadcrumbs-list]{width:${width}px;column-gap:0}[data-slot=breadcrumbs-item]{width:50px;box-sizing:border-box}`}</style>
      <BreadcrumbsTrail items={trail()} {...props} />
    </>
  );
}

const list = () => document.querySelector("[data-slot=breadcrumbs-list]") as HTMLElement;
/** What can be seen of the trail, in order. */
const shown = () =>
  within(list())
    .getAllByRole("listitem")
    .map((item) => item.querySelector("[data-slot$=text],[data-slot$=menu-label]")?.textContent);

/** Says how wide the window is. */
function setPhone(isPhone: boolean) {
  const original = window.matchMedia;
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    query.includes("40rem")
      ? ({
          ...original(query),
          matches: isPhone,
          addEventListener() {},
          removeEventListener() {},
        } as unknown as MediaQueryList)
      : original(query),
  );
}
afterEach(() => {
  vi.restoreAllMocks();
});

describe("BreadcrumbsTrail", () => {
  it("draws every entry while there is room, the last as the current page", () => {
    render(<Row width={300} />);
    expect(shown()).toEqual(pages);
    expect(screen.queryByRole("button")).toBeNull();
    const current = within(list()).getByText("Opening night").parentElement;
    expect(current).toHaveAttribute("aria-current", "page");
    expect(within(list()).queryByRole("link", { name: "Opening night" })).toBeNull();
    expect(within(list()).getByRole("link", { name: "Files" })).toHaveAttribute("href", "/files/");
  });

  it("folds from the second entry on, and keeps the first, the page above and the current one", () => {
    const { unmount } = render(<Row width={250} />);
    expect(shown()).toEqual(["Home", "More pages", "Spring", "Photographs", "Opening night"]);
    unmount();
    render(<Row width={60} />);
    expect(shown()).toEqual(["Home", "More pages", "Photographs", "Opening night"]);
  });

  it("brings entries back when the row grows", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Row width={200} />);
    expect(shown()).toHaveLength(4);
    rerender(<Row width={300} />);
    act(() => triggerResize(list()));
    act(() => vi.advanceTimersByTime(20));
    vi.useRealTimers();
    expect(shown()).toEqual(pages);
  });

  it("shortens names only when nothing is left to fold", () => {
    const { unmount } = render(<Row width={250} />);
    const home = () => within(list()).getByRole("link", { name: "Home" });
    expect(home()).not.toHaveAttribute("title");
    unmount();
    render(<Row width={200} />);
    expect(home()).toHaveAttribute("title", "Home");
  });

  it("never folds two or three", () => {
    render(<Row width={20} items={trail(2)} />);
    expect(shown()).toEqual(["Home", "Files"]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("lists the folded pages as links, in order", async () => {
    render(<Row width={200} />);
    await userEvent.click(screen.getByRole("button", { name: "More pages" }));
    const entries = await screen.findAllByRole("menuitem");
    expect(entries.map((entry) => entry.textContent)).toEqual(["Files", "Museum", "Spring"]);
    expect(entries[1]).toHaveAttribute("href", "/museum/");
  });

  it("folds by number with max, and never below three", () => {
    const { rerender } = render(<Row width={900} max={4} />);
    expect(shown()).toEqual(["Home", "More pages", "Spring", "Photographs", "Opening night"]);
    rerender(<Row width={900} max={1} />);
    expect(shown()).toEqual(["Home", "More pages", "Photographs", "Opening night"]);
    rerender(<Row width={900} max={6} />);
    expect(shown()).toEqual(pages);
    rerender(<Row width={60} fold="none" />);
    expect(shown()).toEqual(pages);
    expect(list()).toHaveClass("flex-wrap");
  });

  it("draws nothing without entries, and one as the current page alone", () => {
    const { container, rerender } = render(<BreadcrumbsTrail items={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<BreadcrumbsTrail items={trail(1)} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(list()).not.toHaveClass("max-sm:hidden");
    expect(shown()).toEqual(["Home"]);
  });

  it("gives a phone a link to the nearest page above that has an address", () => {
    const { rerender } = render(<BreadcrumbsTrail items={trail()} />);
    const back = () => document.querySelector("[data-slot=breadcrumbs-back]");
    expect(back()).toHaveTextContent("Back to Photographs");
    expect(back()).toHaveAttribute("href", "/photographs/");
    expect(back()).toHaveClass("sm:hidden");
    expect(list()).toHaveClass("max-sm:hidden");
    rerender(
      <BreadcrumbsTrail
        items={[{ label: "Home", href: "/" }, { label: "Drafts" }, { label: "Letter" }]}
        backLabel={(page) => `Zurück zu ${page}`}
      />,
    );
    expect(back()).toHaveTextContent("Zurück zu Home");
    rerender(<BreadcrumbsTrail items={trail()} phone="fold" />);
    expect(back()).toBeNull();
    expect(list()).not.toHaveClass("max-sm:hidden");
  });

  it("scrolls on a phone instead of folding when asked", () => {
    setPhone(true);
    render(<Row width={60} phone="scroll" />);
    expect(shown()).toEqual(pages);
    expect(list().tagName).toBe("OL");
    expect(list()).toHaveAttribute("data-axis", "x");
  });

  it("scrolls on a phone only: elsewhere nothing would cut the focus rings off", () => {
    render(<Row width={900} phone="scroll" />);
    expect(list()).toHaveClass("sm:overflow-visible");
  });

  it("folds by width on a phone when asked, whatever it does elsewhere", () => {
    setPhone(true);
    render(<Row width={200} fold="none" phone="fold" />);
    expect(shown()).toHaveLength(4);
  });

  it("draws links with the router's own, in the trail, the menu and the link back", async () => {
    render(
      <Row
        width={200}
        renderLink={({ href }) => createElement("a", { href: `/app${href}`, "data-router": "" })}
      />,
    );
    expect(within(list()).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/app/home/",
    );
    expect(document.querySelector("[data-slot=breadcrumbs-back]")).toHaveAttribute("data-router");
    await userEvent.click(screen.getByRole("button", { name: "More pages" }));
    expect(await screen.findByRole("menuitem", { name: "Files" })).toHaveAttribute(
      "href",
      "/app/files/",
    );
  });

  it("writes data for search engines with whole addresses, and can't be broken out of", () => {
    const { container, rerender } = render(
      <BreadcrumbsTrail
        items={[{ label: "Home", href: "/" }, { label: "</script><b>" }]}
        structuredData="https://example.com"
      />,
    );
    const script = () => container.querySelector("script");
    expect(script()?.innerHTML).not.toContain("<");
    expect(JSON.parse(script()?.innerHTML ?? "")).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://example.com/" },
        { "@type": "ListItem", position: 2, name: "</script><b>" },
      ],
    });
    // "/" alone is no whole address, and a page above without one is unknown.
    rerender(<BreadcrumbsTrail items={trail(2)} structuredData />);
    expect(script()).toBeNull();
    rerender(
      <BreadcrumbsTrail
        items={[{ label: "Drafts" }, { label: "Letter" }]}
        structuredData="https://example.com"
      />,
    );
    expect(script()).toBeNull();
  });

  it("sends all links from the server, in one line that is cut off", () => {
    const html = renderToString(<BreadcrumbsTrail items={trail()} />);
    for (const { href } of trail().slice(0, -1)) expect(html).toContain(`href="${href}"`);
    expect(html).toContain("overflow-hidden");
    expect(html).toContain("flex-nowrap");
    expect(renderToString(<BreadcrumbsTrail items={trail()} fold="none" phone="fold" />)).toContain(
      "max-sm:overflow-hidden",
    );
  });

  it("forwards ref and puts className last", () => {
    const ref = createRef<HTMLElement>();
    render(<BreadcrumbsTrail ref={ref} items={trail(2)} className="w-40" label="Folders" />);
    expect(screen.getByRole("navigation", { name: "Folders" })).toBe(ref.current);
    expect(ref.current).toHaveClass("w-40");
    expect(ref.current).not.toHaveClass("w-full");
  });

  it("has no axe violations", async () => {
    render(<Row width={200} />);
    await expectNoA11yViolations(document.body);
  });
});

describe("BreadcrumbsMenu", () => {
  it("is named after its label, and after any text in it first", () => {
    const { rerender } = render(<BreadcrumbsMenu items={trail(2)} />);
    expect(screen.getByRole("button", { name: "More pages" })).toHaveAttribute(
      "aria-haspopup",
      "menu",
    );
    rerender(
      <BreadcrumbsMenu items={trail(2)} label="Other projects">
        Museum
      </BreadcrumbsMenu>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName(/^Museum\s?Other projects$/);
  });

  it("marks the current neighbour, and greys one without an address", async () => {
    render(
      <BreadcrumbsMenu
        items={[
          { label: "Museum", href: "/museum/", current: true },
          { label: "Library", href: "/library/" },
          { label: "School" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button"));
    const [museum, library, school] = await screen.findAllByRole("menuitem");
    expect(museum).toHaveAttribute("aria-current", "true");
    expect(library).not.toHaveAttribute("aria-current");
    expect(school).toHaveAttribute("aria-disabled", "true");
  });
});
