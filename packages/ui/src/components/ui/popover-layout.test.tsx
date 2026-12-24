import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./popover.js";
import {
  PopoverArrow,
  PopoverBody,
  PopoverFooter,
  PopoverHeader,
  type PopoverHeaderProps,
} from "./popover-layout.js";

afterEach(() => vi.restoreAllMocks());

function Filters({
  header,
  arrow,
  field = true,
  ...props
}: PopoverContentProps & { header?: PopoverHeaderProps; arrow?: boolean; field?: boolean }) {
  return (
    <Popover>
      <PopoverTrigger>Filter</PopoverTrigger>
      <PopoverContent {...props}>
        <PopoverHeader {...header}>
          <PopoverTitle>Filter orders</PopoverTitle>
        </PopoverHeader>
        <PopoverBody data-testid="body">
          {field ? <input aria-label="Customer" /> : "Orders of the last year."}
        </PopoverBody>
        <PopoverFooter>
          <button type="button">Apply</button>
        </PopoverFooter>
        {arrow && <PopoverArrow />}
      </PopoverContent>
    </Popover>
  );
}

const openIt = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Filter" }));
  return screen.findByRole("dialog", { name: "Filter orders" });
};

describe("PopoverContent", () => {
  it("is as it was when none of this is used", async () => {
    render(
      <Popover defaultOpen>
        <PopoverContent>
          <PopoverTitle>Invite people</PopoverTitle>
          <PopoverDescription>They get an email.</PopoverDescription>
        </PopoverContent>
      </Popover>,
    );
    const popup = await screen.findByRole("dialog");
    expect(defaultClasses(popup)).toEqual(
      expect.arrayContaining(["flex", "w-72", "flex-col", "gap-3", "p-4", "overflow-y-auto"]),
    );
    expect(popup).not.toHaveAttribute("data-size");
    expect(popup).not.toHaveAttribute("data-padding");
    expect([...popup.children].map(({ localName }) => localName)).toEqual(["h2", "p"]);
    expect(popup.parentElement?.querySelector("svg")).toBeNull();
  });

  it("takes a width, and lets its content go to the edge", async () => {
    render(<Filters size="lg" padding="none" />);
    const popup = await openIt();
    expect(popup).toHaveAttribute("data-size", "lg");
    expect(popup).toHaveAttribute("data-padding", "none");
    expect(popup).toHaveClass("w-96", "p-0", "gap-0");
    expect(popup).not.toHaveClass("w-72");
  });
});

describe("PopoverArrow", () => {
  it("stands beside the popover, hidden from screen readers, and goes with it", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Popover defaultOpen>
        <PopoverTrigger>Help</PopoverTrigger>
        <PopoverContent>
          <PopoverArrow ref={ref} className="extra" />
          <PopoverTitle>Help</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    const popup = await screen.findByRole("dialog");
    // Inside, it would be cut off: the popover scrolls.
    expect(popup.parentElement).toContainElement(ref.current);
    expect(popup).not.toContainElement(ref.current);
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    expect(ref.current).toHaveClass("extra");
    expect(ref.current).toHaveAttribute("data-slot", "popover-arrow");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(document.querySelector("[data-slot=popover-arrow]")).toBeNull());
  });

  it("says where it belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PopoverArrow />)).toThrow("must be inside a PopoverContent");
  });
});

describe("PopoverHeader", () => {
  it("closes the popover with a button that has a name, and gives the focus back", async () => {
    render(<Filters header={{ showCloseButton: true, closeLabel: "Schließen" }} />);
    await openIt();
    await userEvent.click(screen.getByRole("button", { name: "Schließen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByRole("button", { name: "Filter" })).toHaveFocus());
  });

  it("leaves the first focus to the content, not to its close button", async () => {
    render(<Filters header={{ showCloseButton: true }} />);
    await openIt();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Customer" })).toHaveFocus());
  });

  it("has no close button by itself", async () => {
    render(<Filters />);
    await openIt();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });
});

describe("PopoverBody", () => {
  /** jsdom has no layout: everything here is higher than it may be. */
  function overflow() {
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(300);
  }

  it("is a Tab stop with the title's name while it scrolls and holds nothing to focus", async () => {
    overflow();
    render(<Filters field={false} />);
    await openIt();
    const body = await screen.findByRole("region", { name: "Filter orders" });
    expect(body).toHaveAttribute("tabindex", "0");
    expect(body).toHaveAttribute("data-more-below", "");
  });

  it("is none with a field in it, or when everything fits", async () => {
    const { unmount } = render(<Filters field={false} />);
    await openIt();
    expect(screen.getByTestId("body")).not.toHaveAttribute("tabindex");
    unmount();
    overflow();
    render(<Filters />);
    await openIt();
    expect(screen.getByTestId("body")).not.toHaveAttribute("tabindex");
  });
});

it("has a data-slot on each part and no axe violations", async () => {
  render(<Filters arrow header={{ showCloseButton: true }} />);
  const popup = await openIt();
  for (const slot of ["header", "header-close", "body", "footer"]) {
    expect(popup.querySelector(`[data-slot=popover-${slot}]`)).not.toBeNull();
  }
  await expectNoA11yViolations(document.body);
});
