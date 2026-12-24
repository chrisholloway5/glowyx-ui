import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
  type DrawerTriggerProps,
} from "./drawer.js";

interface Member {
  name: string;
  email: string;
}

const ada: Member = { name: "Ada Lovelace", email: "ada@example.com" };
const grace: Member = { name: "Grace Hopper", email: "grace@example.com" };

// A wrapper that names our props types keeps the payload's type.
function MemberDrawer(props: DrawerProps<Member>) {
  return <Drawer {...props} />;
}

function MemberTrigger(props: DrawerTriggerProps<Member>) {
  return <DrawerTrigger {...props} />;
}
// Wrappers often take the display name of the part they wrap.
MemberTrigger.displayName = DrawerTrigger.displayName;

// A trigger with a payload, one without, and a button that opens it through its state.
function Members() {
  const [open, setOpen] = useState(false);
  return (
    <Drawer<Member> open={open} onOpenChange={setOpen}>
      {({ payload }) => (
        <>
          <DrawerTrigger payload={ada}>Ada</DrawerTrigger>
          <DrawerTrigger>New member</DrawerTrigger>
          <button type="button" onClick={() => setOpen(true)}>
            Open through state
          </button>
          <DrawerContent>
            <DrawerTitle>{payload?.name ?? "Nobody yet"}</DrawerTitle>
          </DrawerContent>
        </>
      )}
    </Drawer>
  );
}

interface DemoProps {
  defaultOpen?: boolean;
  side?: DrawerSide;
  onOpenChange?: (open: boolean, details: unknown) => void;
}

function Demo({ defaultOpen, side, onOpenChange }: DemoProps) {
  return (
    <Drawer defaultOpen={defaultOpen} side={side} onOpenChange={onOpenChange}>
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list of results.</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <DrawerClose>Apply filters</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

describe("Drawer", () => {
  it("opens as a dialog named by its title and described by its description", async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    const dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog).toHaveAccessibleDescription("Narrow the list of results.");
  });

  it.each([
    ["top", "up"],
    ["right", "right"],
    ["bottom", "down"],
    ["left", "left"],
  ] as const)("slides from the %s edge", async (side, direction) => {
    render(<Demo side={side} defaultOpen />);
    const popup = await screen.findByRole("dialog");
    expect(popup).toHaveAttribute("data-slot", "drawer-content");
    expect(popup).toHaveAttribute("data-swipe-direction", direction);
  });

  it("slides from the right by default", async () => {
    render(<Demo defaultOpen />);
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-swipe-direction", "right");
  });

  it("closes with its close button, named by closeLabel", async () => {
    const { unmount } = render(<Demo defaultOpen />);
    await screen.findByRole("dialog");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    unmount();
    render(
      <Drawer defaultOpen>
        <DrawerContent closeLabel="Fermer">
          <DrawerTitle>Filtres</DrawerTitle>
        </DrawerContent>
      </Drawer>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Fermer" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("hides the close button with showCloseButton={false}", async () => {
    render(
      <Drawer defaultOpen>
        <DrawerContent showCloseButton={false}>
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerContent>
      </Drawer>,
    );
    await screen.findByRole("dialog");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("Escape closes it and returns focus to the trigger", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("button", { name: "Filters" });
    await userEvent.click(trigger);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("Escape inside a Dialog closes the drawer but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Drawer>
            <DrawerTrigger>Open filters</DrawerTrigger>
            <DrawerContent>
              <DrawerTitle>Filters</DrawerTitle>
            </DrawerContent>
          </Drawer>
        </DialogContent>
      </Dialog>,
    );
    const trigger = await screen.findByRole("button", { name: "Open filters" });
    await userEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Filters" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  // On a phone the strip beside the drawer is its viewport, which sits over the backdrop, so a tap
  // there lands on the viewport rather than the backdrop.
  it("closes when the viewport strip beside it is pressed", async () => {
    const onOpenChange = vi.fn();
    render(<Demo defaultOpen onOpenChange={onOpenChange} />);
    const popup = await screen.findByRole("dialog");
    const viewport = popup.closest<HTMLElement>("[data-slot=drawer-viewport]");
    if (!viewport) throw new Error("the drawer has no viewport");
    await userEvent.click(viewport);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" }),
    );
    await waitFor(() => expect(popup).not.toHaveAttribute("data-open"));
  });

  it("reports closing through onOpenChange", async () => {
    const onOpenChange = vi.fn();
    render(<Demo defaultOpen onOpenChange={onOpenChange} />);
    await userEvent.click(await screen.findByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("merges className last and forwards ref on DrawerContent", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Drawer defaultOpen>
        <DrawerContent ref={ref} className="rounded-none extra">
          <DrawerTitle>Title</DrawerTitle>
        </DrawerContent>
      </Drawer>,
    );
    const popup = await screen.findByRole("dialog");
    expect(ref.current).toBe(popup);
    expect(popup).toHaveClass("extra", "rounded-none");
  });

  it("puts data-slot on every part", async () => {
    render(<Demo defaultOpen />);
    const popup = await screen.findByRole("dialog");
    expect(screen.getByRole("button", { name: "Filters", hidden: true })).toHaveAttribute(
      "data-slot",
      "drawer-trigger",
    );
    expect(popup).toHaveAttribute("data-slot", "drawer-content");
    expect(popup.closest("[data-slot=drawer-viewport]")).not.toBeNull();
    expect(document.querySelector("[data-slot=drawer-backdrop]")).not.toBeNull();
    expect(popup.querySelector("[data-slot=drawer-inner]")).not.toBeNull();
    expect(document.querySelector("[data-slot=drawer-header]")).not.toBeNull();
    expect(document.querySelector("[data-slot=drawer-footer]")).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Filters" })).toHaveAttribute(
      "data-slot",
      "drawer-title",
    );
    expect(screen.getByText("Narrow the list of results.")).toHaveAttribute(
      "data-slot",
      "drawer-description",
    );
    expect(screen.getByRole("button", { name: "Apply filters" })).toHaveAttribute(
      "data-slot",
      "drawer-close",
    );
    expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute(
      "data-slot",
      "drawer-close",
    );
  });

  it("merges className after the base on header and footer, and renders through render", () => {
    render(
      <>
        <DrawerHeader data-testid="header" render={<header />} className="gap-4" />
        <DrawerFooter data-testid="footer" className="extra" />
      </>,
    );
    expect(screen.getByTestId("header").tagName).toBe("HEADER");
    expect(screen.getByTestId("header")).toHaveClass("gap-4");
    expect(screen.getByTestId("header")).not.toHaveClass("gap-1.5");
    expect(screen.getByTestId("footer")).toHaveClass("flex", "mt-auto", "extra");
  });

  // The type checks run in npm run typecheck; Vitest itself does not check types.
  it("gives its children the payload of the trigger that opened it, with its type", async () => {
    render(
      <Drawer<Member>>
        {({ payload }) => (
          <>
            <DrawerTrigger payload={ada}>Ada</DrawerTrigger>
            <DrawerTrigger payload={grace}>Grace</DrawerTrigger>
            <DrawerContent>
              {/* @ts-expect-error a Member has no phone, so the payload has its type */}
              <p>{payload?.phone}</p>
              <DrawerTitle>{payload?.name}</DrawerTitle>
            </DrawerContent>
          </>
        )}
      </Drawer>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Grace" }));
    expect(await screen.findByRole("dialog", { name: "Grace Hopper" })).toBeInTheDocument();
  });

  it("keeps the last trigger's payload when opened through open, until a trigger without one", async () => {
    render(<Members />);
    for (const [button, title] of [
      ["Ada", "Ada Lovelace"],
      ["Open through state", "Ada Lovelace"],
      ["New member", "Nobody yet"],
      ["Open through state", "Nobody yet"],
    ] as const) {
      await userEvent.click(screen.getByRole("button", { name: button }));
      expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    }
  });

  it("takes a Base UI handle, whose type its triggers and its children follow", async () => {
    const handle = BaseDrawer.createHandle<Member>();
    render(
      <>
        <MemberTrigger handle={handle} payload={ada}>
          Ada
        </MemberTrigger>
        <DrawerTrigger handle={handle} payload={grace}>
          Grace
        </DrawerTrigger>
        {/* @ts-expect-error the handle is for a Member, and this payload lacks its email */}
        <DrawerTrigger handle={handle} payload={{ name: "Ada Lovelace" }} />
        <MemberDrawer handle={handle}>
          {({ payload }) => (
            <DrawerContent>
              <DrawerTitle>{payload?.email}</DrawerTitle>
            </DrawerContent>
          )}
        </MemberDrawer>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Ada" }));
    expect(await screen.findByRole("dialog", { name: "ada@example.com" })).toBeInTheDocument();
  });

  it("leaves the payload unknown when nothing names its type", () => {
    const props: DrawerProps = {
      // @ts-expect-error unknown until it is narrowed
      children: ({ payload }) => payload.name,
    };
    expect(props.children).toBeTypeOf("function");
  });

  // Our popup does not follow Base UI's snap points: the drawer would open at full height.
  it("does not offer Base UI's snap points", () => {
    type SnapProp =
      | "snapPoints"
      | "snapPoint"
      | "defaultSnapPoint"
      | "onSnapPointChange"
      | "snapToSequentialPoints";
    // Lacks a property, and fails to compile, as soon as DrawerProps has one of the five.
    const offered: Record<Extract<keyof DrawerProps, SnapProp>, true> = {};
    expect(offered).toEqual({});
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("Narrow the list of results.");
  });

  it("has no axe violations, closed and open", async () => {
    const { unmount } = render(<Demo />);
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Demo defaultOpen />);
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });
});
