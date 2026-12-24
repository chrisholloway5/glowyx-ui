import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import {
  Tabs,
  TabsContent,
  TabsList,
  type TabsListProps,
  type TabsProps,
  TabsTrigger,
} from "./tabs.js";
import { TabsCount, TabsIndicator } from "./tabs-variants.js";

/** The classes that a list and a tab had in 0.1.0, before there was anything to choose. */
const LIST_010 =
  "inline-flex w-fit max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-[calc(var(--radius)*4)] bg-muted p-1 scroll-px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-xl forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-1.5 forced-colors:scroll-px-1.5";
const TAB_010 =
  "relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[calc(var(--radius)*4)] px-3.5 font-medium text-muted-foreground text-sm focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-active:bg-background data-active:text-foreground data-active:shadow-foreground/6 data-active:shadow-xs after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 data-active:after:opacity-100 data-[orientation=vertical]:justify-start disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 not-forced-colors:disabled:not-data-active:hover:text-muted-foreground not-forced-colors:data-disabled:not-data-active:hover:text-muted-foreground data-active:forced-color-adjust-none forced-colors:data-active:bg-[Highlight] forced-colors:data-active:text-[HighlightText] forced-colors:data-active:[box-shadow:none] forced-colors:data-active:focus-visible:outline-[CanvasText] forced-colors:after:bg-current forced-colors:data-active:**:border-current! forced-colors:data-active:**:bg-transparent! forced-colors:data-active:**:text-inherit! forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:data-active:disabled:bg-[GrayText] forced-colors:data-active:disabled:text-[Canvas] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100 forced-colors:data-active:data-disabled:bg-[GrayText] forced-colors:data-active:data-disabled:text-[Canvas] motion-reduce:transition-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0";
const sorted = (classes: string) => classes.split(" ").sort();

const names = ["Overview", "Orders", "Products", "Customers", "Reports"];

/**
 * jsdom lays nothing out, but gives back a width that is set. The box is 200px, a tab 60, the button 50:
 * two tabs fit beside the button.
 */
const css =
  "[data-slot=tabs-list-box]{width:200px;padding:0;column-gap:0}[data-slot=tabs-trigger]{width:60px}[data-slot=tabs-more-box]{width:50px}";

function Shop({
  list,
  width = "200px",
  disabled,
  indicator = false,
  ...props
}: Partial<TabsProps> & {
  list?: Partial<TabsListProps>;
  width?: string;
  disabled?: string;
  indicator?: boolean;
}) {
  return (
    <>
      <style>{css.replace("200px", width)}</style>
      <Tabs defaultValue="Overview" {...props}>
        <TabsList aria-label="Shop" {...list}>
          {names.map((name) => (
            <TabsTrigger key={name} value={name} disabled={name === disabled}>
              {name}
            </TabsTrigger>
          ))}
          {indicator && <TabsIndicator />}
        </TabsList>
        {names.map((name) => (
          <TabsContent key={name} value={name}>
            All about {name}
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}

const shownTabs = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const moreButton = () => screen.getByRole("button", { name: /more tabs?$/ });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TabsList looks", () => {
  it("draws exactly what 0.1.0 drew without the new props", () => {
    render(<Shop />);
    const list = screen.getByRole("tablist");
    expect(defaultClasses(list).sort()).toEqual(sorted(LIST_010));
    expect(defaultClasses(screen.getAllByRole("tab")[0]).sort()).toEqual(sorted(TAB_010));
    expect(list.parentElement).toHaveAttribute("data-slot", "tabs");
  });

  it("puts className and ref on the tablist, also when there is a box around it", () => {
    for (const overflow of ["clip", "arrows", "menu"] as const) {
      const ref = createRef<HTMLDivElement>();
      const { unmount } = render(<Shop list={{ overflow, ref, className: "gap-3" } as never} />);
      expect(ref.current).toBe(screen.getByRole("tablist"));
      expect(defaultClasses(ref.current).filter((name) => /^gap-/.test(name))).toEqual(["gap-3"]);
      unmount();
    }
  });

  it("lets a vertical list be, whatever overflow says", () => {
    render(<Shop orientation="vertical" list={{ overflow: "menu", variant: "line" }} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("tab")).toHaveLength(5);
    expect(screen.getByRole("tablist").parentElement).toHaveAttribute("data-slot", "tabs");
  });

  it("server-renders every tab and no button", () => {
    const html = renderToString(<Shop list={{ overflow: "menu" }} indicator />);
    expect(html.match(/role="tab"/g)).toHaveLength(5);
    expect(html).not.toContain("aria-haspopup");
  });
});

describe("TabsList with a menu", () => {
  it("has no button while every tab fits", () => {
    render(<Shop list={{ overflow: "menu" }} width="300px" />);
    expect(screen.getAllByRole("tab")).toHaveLength(5);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the selected tab in the row and offers the others, outside of the tablist", async () => {
    render(<Shop defaultValue="Reports" list={{ overflow: "menu" }} />);
    expect(shownTabs()).toEqual(["Overview", "Reports"]);
    const more = moreButton();
    expect(more).toHaveAccessibleName("3 more tabs");
    expect(screen.getByRole("tablist")).not.toContainElement(more);
    await userEvent.click(more);
    // The first menu of the file takes longer than the usual second on a busy computer.
    const menu = await screen.findByRole("menu", {}, { timeout: 10_000 });
    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Orders", "Products", "Customers"]);
  });

  it("selects the tab that is chosen, brings it into the row and gives it the focus", async () => {
    const onValueChange = vi.fn();
    render(<Shop list={{ overflow: "menu" }} onValueChange={onValueChange} />);
    expect(shownTabs()).toEqual(["Overview", "Orders"]);
    await userEvent.click(moreButton());
    await userEvent.click(await screen.findByRole("menuitem", { name: "Customers" }));
    const tab = await screen.findByRole("tab", { name: "Customers" });
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(shownTabs()).toEqual(["Overview", "Customers"]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["Customers"]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("All about Customers");
    await vi.waitFor(() => expect(tab).toHaveFocus());
  });

  it("leaves everything as it is when the owner refuses", async () => {
    render(<Shop list={{ overflow: "menu" }} onValueChange={(_, details) => details.cancel()} />);
    await userEvent.click(moreButton());
    await userEvent.click(await screen.findByRole("menuitem", { name: "Reports" }));
    expect(shownTabs()).toEqual(["Overview", "Orders"]);
    await vi.waitFor(() => expect(moreButton()).toHaveFocus());
  });

  it("follows a value from outside", () => {
    const shop = (value: string) => (
      <Shop defaultValue={undefined} value={value} list={{ overflow: "menu" }} />
    );
    const { rerender } = render(shop("Overview"));
    rerender(shop("Products"));
    return vi.waitFor(() => expect(shownTabs()).toEqual(["Overview", "Products"]));
  });

  it("keeps the tab from the menu in the row when the arrow keys leave it", async () => {
    render(<Shop defaultValue="Overview" list={{ overflow: "menu" }} />);
    await userEvent.click(moreButton());
    await userEvent.click(await screen.findByRole("menuitem", { name: "Reports" }));
    await vi.waitFor(() => expect(screen.getByRole("tab", { name: "Reports" })).toHaveFocus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    expect(shownTabs()).toEqual(["Overview", "Reports"]);
  });

  /** Tabs that people can close, or open more of. */
  const files = (open: string[], value: string) => (
    <>
      <style>{css}</style>
      <Tabs value={value}>
        <TabsList aria-label="Files" overflow="menu">
          {open.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </>
  );

  it("keeps the selected tab and its focus when one before it is closed", () => {
    const { rerender } = render(files(names, "Reports"));
    const tab = screen.getByRole("tab", { name: "Reports" });
    tab.focus();
    rerender(files(names.slice(1), "Reports"));
    expect(tab).toBeInTheDocument();
    expect(tab).toHaveFocus();
    expect(shownTabs()).toEqual(["Orders", "Reports"]);
  });

  it("keeps a selected tab in the row that is drawn anew", async () => {
    const { rerender } = render(files(names, "Reports"));
    // The same tab for the app, another element for the page.
    const again = (
      <>
        <style>{css}</style>
        <Tabs value="Reports">
          <TabsList aria-label="Files" overflow="menu">
            {names.map((name) => (
              <TabsTrigger key={`${name}-2`} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </>
    );
    rerender(again);
    await vi.waitFor(() => expect(shownTabs()).toEqual(["Overview", "Reports"]));
  });

  it("walks the tabs in the row only", async () => {
    render(<Shop list={{ overflow: "menu" }} />);
    await userEvent.click(screen.getByRole("tab", { name: "Overview" }));
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Orders" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    await userEvent.tab();
    expect(moreButton()).toHaveFocus();
  });

  it("shows a disabled tab greyed in the menu, and takes words of the caller's", async () => {
    render(
      <Shop
        disabled="Reports"
        list={{
          overflow: "menu",
          labels: { more: (n) => `${n} weitere`, moreName: (n) => `${n} weitere Tabs` },
        }}
      />,
    );
    const more = screen.getByRole("button", { name: "3 weitere Tabs" });
    expect(more).toHaveTextContent("3 weitere");
    await userEvent.click(more);
    expect(await screen.findByRole("menuitem", { name: "Reports" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("TabsList with arrows", () => {
  /** A list of 500px with `room` for the box, and 40px gone for each arrow. */
  function layOut(room: () => number) {
    const width = (element: Element) => {
      const slot = element.getAttribute("data-slot");
      if (slot === "tabs-list-box") return room();
      const arrows = document.querySelectorAll("[data-slot=tabs-arrow]").length;
      return slot === "tabs-list" ? room() - 40 * arrows : 0;
    };
    vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
      return width(this);
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return width(this);
    });
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
      return this.getAttribute("data-slot") === "tabs-list" ? Math.max(500, width(this)) : 0;
    });
  }
  const arrows = () =>
    [...document.querySelectorAll<HTMLElement>("[data-slot=tabs-arrow]")].map(
      (arrow) => arrow.dataset.side,
    );

  it("shows them when there is more, for the pointer alone", async () => {
    layOut(() => 300);
    const { container } = render(<Shop list={{ overflow: "arrows" }} />);
    await vi.waitFor(() => expect(arrows()).toEqual(["start", "end"]));
    expect(screen.queryByRole("button")).toBeNull();
    const list = screen.getByRole("tablist");
    const scrollBy = vi.fn();
    list.scrollBy = scrollBy;
    const arrow = container.querySelector("[data-side=end]");
    if (arrow) await userEvent.click(arrow);
    expect(scrollBy).toHaveBeenCalledWith({ left: 176, behavior: "smooth" });
    expect(document.body).toHaveFocus();
  });

  it("takes them away as soon as everything fits without them", async () => {
    let room = 300;
    layOut(() => room);
    const { rerender } = render(<Shop list={{ overflow: "arrows" }} />);
    await vi.waitFor(() => expect(arrows()).toEqual(["start", "end"]));
    // Beside the arrows there would still be too little.
    room = 510;
    rerender(<Shop list={{ overflow: "arrows" }} />);
    await vi.waitFor(() => expect(arrows()).toEqual([]));
  });
});

describe("TabsIndicator", () => {
  /** Tabs of 100px beside each other. */
  function layOut() {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(32);
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.role === "tab" || this.getAttribute("role") === "tab"
        ? names.indexOf(this.textContent ?? "") * 100
        : 0;
    });
  }
  const mark = () => document.querySelector<HTMLElement>("[data-slot=tabs-indicator]");

  it("is in place at once, and only then glides to another tab", async () => {
    layOut();
    render(<Shop defaultValue="Products" indicator />);
    expect(mark()).not.toHaveAttribute("hidden");
    expect(mark()?.style).toMatchObject({ left: "200px", width: "100px" });
    expect(mark()?.style.transitionDuration).toBe("0s");
    expect(mark()).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Orders" }));
    await vi.waitFor(() => expect(mark()?.style.left).toBe("100px"));
    expect(mark()?.style.transitionDuration).toBe("");
  });

  it("takes the mark from the tabs, which draw it themselves until then", () => {
    layOut();
    const { unmount } = render(<Shop indicator />);
    expect(screen.getAllByRole("tab")[0]).not.toHaveClass("data-active:bg-background");
    unmount();
    const html = renderToString(<Shop indicator />);
    expect(html).toContain("data-active:bg-background");
    expect(html).toMatch(
      /<span[^>]*hidden=""[^>]*data-slot="tabs-indicator"|data-slot="tabs-indicator"[^>]*hidden=""/,
    );
  });
});

describe("TabsCount", () => {
  it("belongs to the tab's name, written out in full", () => {
    render(
      <Tabs defaultValue="open">
        <TabsList aria-label="Requests">
          <TabsTrigger value="open">
            Open
            <TabsCount value={1482} locale="en-US" />
          </TabsTrigger>
          <TabsTrigger value="mine">
            Yours
            <TabsCount value={0} label="none open" />
          </TabsTrigger>
          <TabsTrigger value="new">
            New
            <TabsCount value={null} />
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    const [open, yours, fresh] = screen.getAllByRole("tab");
    expect(open).toHaveAccessibleName("Open, 1,482");
    expect(open).toHaveTextContent("99+");
    expect(yours).toHaveAccessibleName("Yours, none open");
    expect(fresh).toHaveTextContent(/^New$/);
  });

  it("has no axe violations beside an indicator and a menu", async () => {
    render(<Shop list={{ overflow: "menu", variant: "line" }} indicator />);
    await expectNoA11yViolations(document.body);
  });
});
