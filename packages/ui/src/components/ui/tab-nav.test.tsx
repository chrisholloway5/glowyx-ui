import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { TabNav, TabNavCount, TabNavLink, type TabNavProps } from "./tab-nav.js";

const pages = [
  { href: "/project", name: "Overview" },
  { href: "/project/activity", name: "Activity" },
  { href: "/project/files", name: "Files" },
  { href: "/project/settings", name: "Settings" },
];

const nav = (props: Partial<TabNavProps> = {}) => (
  <TabNav label="Project" {...props}>
    {pages.map(({ href, name }) => (
      <TabNavLink key={href} href={href}>
        {name}
      </TabNavLink>
    ))}
  </TabNav>
);
/** One of the caller's own, whose link can't be seen from outside. */
const Entry = ({ href }: { href: string }) => <TabNavLink href={href}>{href}</TabNavLink>;
/** Another one, which doesn't even call it an address. */
const Page = ({ to }: { to: string }) => <TabNavLink href={to}>{to}</TabNavLink>;
const Router = forwardRef<HTMLAnchorElement, ComponentProps<"a">>(function Router(props, ref) {
  return <a data-router="" {...props} ref={ref} />;
});

const current = () => screen.getAllByRole("link", { current: "page" }).map((el) => el.textContent);
const link = (name: string | RegExp) => screen.getByRole("link", { name });

describe("TabNav", () => {
  it("is a landmark with a list of links, and has no role of a tab", async () => {
    const { container } = render(nav({ path: "/project/files" }));
    expect(screen.getByRole("navigation", { name: "Project" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(container.querySelector("[role^=tab]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("marks the link with the longest address that fits, and no other", () => {
    const { rerender } = render(nav({ path: "/project/files/12" }));
    expect(current()).toEqual(["Files"]);
    rerender(nav({ path: "/project" }));
    expect(current()).toEqual(["Overview"]);
    rerender(nav({ path: "/projects" }));
    expect(screen.queryAllByRole("link", { current: "page" })).toEqual([]);
  });

  it("marks only that one in a server's HTML too", () => {
    const html = renderToString(nav({ path: "/project/files" }));
    expect(html.match(/ aria-current=/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*href="\/project\/files"/);
  });

  it("finds it among links that a component of the caller's draws", () => {
    render(
      <TabNav label="Project" path="/a/b">
        <Entry href="/a" />
        <Entry href="/a/b" />
      </TabNav>,
    );
    expect(current()).toEqual(["/a/b"]);
  });

  it("doesn't slide the mark at first when it can't see the addresses from outside", () => {
    const animations = recordAnimate();
    render(
      <TabNav label="Project" path="/a/b">
        <Page to="/a" />
        <Page to="/a/b" />
      </TabNav>,
    );
    expect(current()).toEqual(["/a/b"]);
    expect(animations).toHaveLength(0);
  });

  it("lets a link say for itself that it is the current one, or isn't", () => {
    render(
      <TabNav label="Project" path="/a">
        <TabNavLink href="/a" current={false}>
          A
        </TabNavLink>
        <TabNavLink href="/b" current>
          B
        </TabNavLink>
      </TabNav>,
    );
    expect(current()).toEqual(["B"]);
  });

  it("renders a router's link, with its ref and the caller's classes", async () => {
    const follow = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const ref = createRef<HTMLElement>();
    render(
      <TabNav label="Project">
        <TabNavLink
          ref={ref}
          href="/a"
          render={<Router href="/a" />}
          onClick={follow}
          className="px-9"
        >
          A
        </TabNavLink>
      </TabNav>,
    );
    expect(ref.current).toBe(link("A"));
    expect(link("A")).toHaveAttribute("data-router");
    expect(link("A")).toHaveClass("px-9");
    await userEvent.click(link("A"));
    expect(follow).toHaveBeenCalledOnce();
  });

  it("takes a disabled link out of use, but not out of the row", () => {
    render(
      <TabNav label="Project">
        <TabNavLink href="/a" disabled render={<button type="button" />}>
          A
        </TabNavLink>
      </TabNav>,
    );
    expect(link("A")).toHaveAttribute("aria-disabled", "true");
    expect(link("A")).not.toHaveAttribute("href");
    expect(link("A").tagName).toBe("A");
  });

  it("slides the mark from the last link to the next, but not at first or with reduced motion", () => {
    const animations = recordAnimate();
    const { rerender } = render(nav({ path: "/project" }));
    expect(animations).toHaveLength(0);
    rerender(nav({ path: "/project/files" }));
    expect(animations).toHaveLength(1);
    expect(link("Files")).toContainElement(animations[0]?.target as HTMLElement);
    // To "auto" the width would jump halfway.
    const frames = animations[0]?.keyframes as { width: string }[];
    expect(frames.map(({ width }) => width)).toEqual(["0px", "0px"]);
    setReducedMotion(true);
    rerender(nav({ path: "/project" }));
    expect(animations).toHaveLength(1);
  });

  it("marks the section that is read as a location, with spy", () => {
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return new DOMRect(0, this.id === "tools" ? 5000 : 0, 300, 400);
    });
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(500);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(9000);
    render(
      <>
        <TabNav label="Studio" spy={["light", "tools"]}>
          <TabNavLink href="#light">Light</TabNavLink>
          <TabNavLink href="#tools">Tools</TabNavLink>
        </TabNav>
        <section id="light">Light</section>
        <section id="tools">Tools</section>
      </>,
    );
    expect(screen.getAllByRole("link", { current: "location" })).toEqual([link("Light")]);
    vi.restoreAllMocks();
  });

  it("throws for a link outside of it, in words that help", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TabNavLink href="/a">A</TabNavLink>)).toThrow(/inside a <TabNav>/);
    quiet.mockRestore();
  });
});

describe("with a menu", () => {
  let sheet: HTMLStyleElement;
  beforeEach(() => {
    sheet = document.head.appendChild(document.createElement("style"));
    // Three links and the button: 3 × 50 + 40.
    sheet.textContent =
      "[data-slot=tab-nav-list]{width:190px}[data-slot=tab-nav-item]{width:50px}[data-slot=tab-nav-more-item]{width:40px}";
  });
  afterEach(() => sheet.remove());

  // Six pages, so that a few have no room.
  const six = (path: string, props: Partial<TabNavProps> = {}) => (
    <TabNav label="Shop" path={path} overflow="menu" {...props}>
      {["/a", "/b", "/c", "/d", "/e", "/f"].map((href) => (
        <TabNavLink key={href} href={href}>
          {href}
          <TabNavCount value={3} />
        </TabNavLink>
      ))}
    </TabNav>
  );
  const seen = () =>
    screen
      .getAllByRole("link")
      .filter((el) => el.closest("[inert]") === null)
      .map((el) => el.getAttribute("href"));

  it("puts what has no room behind a button that says how many", async () => {
    render(six("/a"));
    expect(seen()).toEqual(["/a", "/b", "/c"]);
    const more = screen.getByRole("button", { name: "More, 3 pages" });
    expect(more).toHaveTextContent("More");
    await userEvent.click(more);
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((el) => el.getAttribute("href"))).toEqual(["/d", "/e", "/f"]);
    expect(items[0]).toHaveAccessibleName("/d, 3");
  });

  it("keeps the current page in the row, in the place of the last that fits", async () => {
    const { rerender } = render(six("/e"));
    expect(seen()).toEqual(["/a", "/b", "/e"]);
    rerender(six("/f"));
    await waitFor(() => expect(seen()).toEqual(["/a", "/b", "/f"]));
  });

  it("takes words of the caller's", () => {
    render(six("/a", { labels: { more: "Mehr", moreName: (count) => `Mehr, ${count} Seiten` } }));
    expect(screen.getByRole("button", { name: "Mehr, 3 Seiten" })).toHaveTextContent("Mehr");
  });
});

describe("TabNavCount", () => {
  const count = (props: ComponentProps<typeof TabNavCount>) => (
    <TabNav label="Requests">
      <TabNavLink href="/open">
        Open
        <TabNavCount locale="en-US" {...props} />
      </TabNavLink>
    </TabNav>
  );

  it("shows 99+ and is read out in full", () => {
    const { rerender } = render(count({ value: 1482 }));
    expect(screen.getByText("99+")).toHaveAttribute("aria-hidden", "true");
    expect(link("Open, 1,482")).toBeInTheDocument();
    rerender(count({ value: 1482, max: 2000, label: "1,482 waiting" }));
    expect(screen.getByText("1,482")).toBeInTheDocument();
    expect(link("Open, 1,482 waiting")).toBeInTheDocument();
  });

  it("shows 0, and nothing for null", () => {
    const { rerender } = render(count({ value: 0 }));
    expect(link("Open, 0")).toBeInTheDocument();
    rerender(count({ value: null }));
    expect(link("Open")).toBeInTheDocument();
  });
});
