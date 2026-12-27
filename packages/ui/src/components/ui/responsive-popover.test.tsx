import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type MouseEvent, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  type ResponsivePopoverContentProps,
  ResponsivePopoverDescription,
  ResponsivePopoverFooter,
  ResponsivePopoverHeader,
  type ResponsivePopoverProps,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
  useResponsivePopover,
} from "./responsive-popover.js";

let wide = true;
const queries = new Map<string, Set<() => void>>();

function setWide(next: boolean) {
  act(() => {
    wide = next;
    for (const listeners of queries.values()) for (const listener of [...listeners]) listener();
  });
}

beforeEach(() => {
  wide = true;
  queries.clear();
  vi.stubGlobal("matchMedia", (query: string) => {
    const listeners = queries.get(query) ?? new Set();
    queries.set(query, listeners);
    return {
      media: query,
      get matches() {
        return query.includes("min-width") && wide;
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    };
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

type FiltersProps = Omit<ResponsivePopoverProps, "children"> & {
  content?: ResponsivePopoverContentProps;
};

function Mode() {
  return <output>{useResponsivePopover().mode}</output>;
}

function Filters({ content, ...props }: FiltersProps) {
  return (
    <ResponsivePopover {...props}>
      <ResponsivePopoverTrigger render={<Button />}>Filter</ResponsivePopoverTrigger>
      <ResponsivePopoverContent {...content}>
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>Filter orders</ResponsivePopoverTitle>
          <ResponsivePopoverDescription>By their state.</ResponsivePopoverDescription>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          <input type="checkbox" aria-label="Paid" />
          <Mode />
        </ResponsivePopoverBody>
        <ResponsivePopoverFooter sheetOnly>
          <ResponsivePopoverClose>Done</ResponsivePopoverClose>
        </ResponsivePopoverFooter>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}

const trigger = () => screen.getByRole("button", { name: "Filter", hidden: true });
const open = async () => {
  await userEvent.click(trigger());
  return screen.findByRole("dialog", { name: "Filter orders" });
};
const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const slots = () =>
  [...document.querySelectorAll<HTMLElement>("[role=dialog], [role=dialog] [data-slot]")].map(
    (part) => part.dataset.slot,
  );

describe("ResponsivePopover", () => {
  it("is Popover on a wide screen, without what only the sheet needs", async () => {
    render(<Filters content={{ size: "lg" }} />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    const popover = await open();
    expect(popover).toHaveAttribute("data-mode", "popover");
    expect(popover).toHaveAttribute("data-size", "lg");
    expect(popover).toHaveAccessibleDescription("By their state.");
    expect(slots()).toEqual([
      "popover-content",
      "popover-header",
      "popover-title",
      "popover-description",
      "popover-body",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("popover");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", popover.id);
    expect(trigger()).toHaveAttribute("data-popup-open");
  });

  it("is Bottom Sheet on a narrow one, from the same parts", async () => {
    wide = false;
    render(<Filters content={{ size: "lg", arrow: true, side: "top" }} />);
    const sheet = await open();
    expect(sheet).toHaveAttribute("data-mode", "sheet");
    expect(sheet).toHaveAccessibleDescription("By their state.");
    expect(slots()).toEqual([
      "bottom-sheet-content",
      "bottom-sheet-handle",
      "bottom-sheet-handle-button",
      "bottom-sheet-grip",
      "bottom-sheet-header",
      "bottom-sheet-title",
      "bottom-sheet-description",
      "bottom-sheet-body",
      "bottom-sheet-footer",
      "responsive-popover-close",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("sheet");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", sheet.id);
  });

  it.each([true, false])(
    "opens with a handler of the page's on its trigger, too: wide %s",
    async (isWide) => {
      wide = isWide;
      const onRow = vi.fn();
      const own = { onClick: vi.fn((event: MouseEvent) => event.stopPropagation()) };
      render(
        // biome-ignore lint/a11y: a row that can be pressed, as lists of files have
        <div onClick={onRow}>
          <ResponsivePopover>
            <ResponsivePopoverTrigger className="ms-2" {...own}>
              Filter
            </ResponsivePopoverTrigger>
            <ResponsivePopoverContent aria-label="Filter orders">
              <Mode />
            </ResponsivePopoverContent>
          </ResponsivePopover>
        </div>,
      );
      expect(await open()).toHaveTextContent(isWide ? "popover" : "sheet");
      expect(own.onClick).toHaveBeenCalledTimes(1);
      expect(onRow).not.toHaveBeenCalled();
      expect(trigger()).toHaveClass("ms-2");
      expect(trigger()).toHaveAttribute("data-slot", "responsive-popover-trigger");
    },
  );

  it("keeps a ticked box when the window gets narrow, and takes the new form next time", async () => {
    render(<Filters />);
    const popover = await open();
    await userEvent.click(screen.getByRole("checkbox", { name: "Paid" }));
    setWide(false);
    expect(screen.getByRole("dialog")).toBe(popover);
    expect(screen.getByRole("checkbox", { name: "Paid" })).toBeChecked();
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(await open()).toHaveAttribute("data-mode", "sheet");
    setWide(true);
    expect(screen.getByRole("dialog")).toHaveAttribute("data-mode", "sheet");
  });

  it("keeps its trigger when the window changes, with the focus on it", () => {
    render(<Filters />);
    const button = trigger();
    button.focus();
    setWide(false);
    expect(trigger()).toBe(button);
    expect(button).toHaveFocus();
  });

  it.each([true, false])(
    "gives the focus to the right thing and back, wide: %s",
    async (isWide) => {
      wide = isWide;
      const ref = createRef<HTMLDivElement>();
      render(<Filters content={{ ref } as ResponsivePopoverContentProps} />);
      trigger().focus();
      await userEvent.keyboard("{Enter}");
      const box = await screen.findByRole("dialog");
      expect(ref.current).toBe(box);
      await waitFor(() =>
        expect(isWide ? screen.getByRole("checkbox", { name: "Paid" }) : box).toHaveFocus(),
      );
      await userEvent.keyboard("{Escape}");
      await gone();
      await waitFor(() => expect(trigger()).toHaveFocus());
    },
  );

  it.each([true, false])("asks its owner once, who may say no, wide: %s", async (isWide) => {
    wide = isWide;
    const onOpenChange = vi.fn((next: boolean, details: { cancel: () => void }) => {
      if (next) details.cancel();
    });
    const { rerender } = render(<Filters onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Filters open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole("dialog")).toHaveAttribute(
      "data-mode",
      isWide ? "popover" : "sheet",
    );
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes the popover by a second press on the trigger, and the sheet by its button", async () => {
    render(<Filters />);
    await open();
    await userEvent.click(trigger());
    await gone();
    setWide(false);
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await gone();
  });

  it.each([true, false])(
    "hands on the payload of the trigger pressed, wide: %s",
    async (isWide) => {
      wide = isWide;
      render(
        <ResponsivePopover<string>>
          {({ payload }) => (
            <>
              <ResponsivePopoverTrigger payload="Ana">First</ResponsivePopoverTrigger>
              <ResponsivePopoverTrigger payload="Ben">Second</ResponsivePopoverTrigger>
              <ResponsivePopoverContent>
                <ResponsivePopoverTitle>{payload}</ResponsivePopoverTitle>
              </ResponsivePopoverContent>
            </>
          )}
        </ResponsivePopover>,
      );
      await userEvent.click(screen.getByRole("button", { name: "Second" }));
      expect(await screen.findByRole("dialog", { name: "Ben" })).toBeInTheDocument();
      expect(screen.getByText("First")).toHaveAttribute("aria-expanded", "false");
    },
  );

  it.each([true, false])(
    "takes the trigger's name without a title, and warns, wide: %s",
    async (isWide) => {
      wide = isWide;
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const { rerender } = render(
        <ResponsivePopover>
          <ResponsivePopoverTrigger>Columns</ResponsivePopoverTrigger>
          <ResponsivePopoverContent>Name, date</ResponsivePopoverContent>
        </ResponsivePopover>,
      );
      await userEvent.click(screen.getByRole("button", { name: "Columns" }));
      expect(await screen.findByRole("dialog", { name: "Columns" })).toBeInTheDocument();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("named after its trigger"));
      rerender(
        <ResponsivePopover key="labelled" defaultOpen>
          <ResponsivePopoverContent aria-label="What the table shows">
            Name
          </ResponsivePopoverContent>
        </ResponsivePopover>,
      );
      warn.mockClear();
      expect(
        await screen.findByRole("dialog", { name: "What the table shows" }),
      ).toBeInTheDocument();
      rerender(<Filters key="titled" defaultOpen />);
      expect(await screen.findByRole("dialog", { name: "Filter orders" })).toBeInTheDocument();
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    },
  );

  it.each([true, false])("hydrates open without a mismatch, wide: %s", async (isWide) => {
    wide = isWide;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    const page = (
      <StrictMode>
        <Filters defaultOpen />
      </StrictMode>
    );
    box.innerHTML = renderToString(page);
    expect(box).toHaveTextContent(/^Filter$/);
    const recovered = vi.fn();
    const root = await act(async () => hydrateRoot(box, page, { onRecoverableError: recovered }));
    const dialog = await screen.findByRole("dialog", { name: "Filter orders" });
    expect(dialog).toHaveAttribute("data-mode", isWide ? "popover" : "sheet");
    expect(recovered).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
    error.mockRestore();
  });

  it("takes a media query of its own, heights for the sheet and an arrow for the popover", async () => {
    const { unmount } = render(<Filters defaultOpen content={{ arrow: true }} />);
    await screen.findByRole("dialog");
    expect(document.querySelector("[data-slot=popover-arrow]")).toBeInTheDocument();
    unmount();
    wide = false;
    render(<Filters breakpoint="(min-width: 64rem)" snapPoints={[0.5, 1]} />);
    expect(queries.has("(min-width: 64rem)")).toBe(true);
    await open();
    expect(document.querySelector("[data-slot=bottom-sheet-handle-text]")).toBeInTheDocument();
  });

  it("opens under a mouse as a popover, and never as a sheet", async () => {
    wide = false;
    render(
      <ResponsivePopover>
        <ResponsivePopoverTrigger openOnHover delay={0}>
          Help
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent>
          <ResponsivePopoverTitle>Help</ResponsivePopoverTitle>
        </ResponsivePopoverContent>
      </ResponsivePopover>,
    );
    const help = screen.getByRole("button", { name: "Help" });
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    await userEvent.hover(help);
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.unhover(help);
    setWide(true);
    await userEvent.hover(help);
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-mode", "popover");
  });

  it("names the sheet's handle with closeLabel", async () => {
    wide = false;
    render(<Filters defaultOpen content={{ closeLabel: "Schließen" }} />);
    expect(await screen.findByRole("button", { name: "Schließen" })).toBeInTheDocument();
  });

  it.each([true, false])("has no axe violations, wide: %s", async (isWide) => {
    wide = isWide;
    render(<Filters defaultOpen />);
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });
});
