import { Popover as BasePopover } from "@base-ui/react/popover";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./popover.js";

interface Member {
  name: string;
  email: string;
}

const ada: Member = { name: "Ada Lovelace", email: "ada@example.com" };
const grace: Member = { name: "Grace Hopper", email: "grace@example.com" };

// A wrapper that names our props types keeps the payload's type.
function MemberPopover(props: PopoverProps<Member>) {
  return <Popover {...props} />;
}

function MemberTrigger(props: PopoverTriggerProps<Member>) {
  return <PopoverTrigger {...props} />;
}

function Demo({ defaultOpen }: { defaultOpen?: boolean }) {
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger>Invite</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Invite people</PopoverTitle>
        <PopoverDescription>They get an email with a link.</PopoverDescription>
        <input aria-label="Email" />
        <PopoverClose>Send invite</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

describe("Popover", () => {
  it("opens as a dialog named by its title and described by its description", async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Invite" }));
    const dialog = await screen.findByRole("dialog", { name: "Invite people" });
    expect(dialog).toHaveAccessibleDescription("They get an email with a link.");
  });

  it("moves focus inside, and Escape returns it to the trigger", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("button", { name: "Invite" });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes on an outside press", async () => {
    render(<Demo defaultOpen />);
    await screen.findByRole("dialog");
    await userEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    render(
      <Popover defaultOpen>
        <PopoverTrigger>Invite</PopoverTrigger>
        <PopoverContent container={host} side="top">
          <PopoverTitle>Invite people</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(host.contains(dialog)).toBe(true);
    expect(host.querySelector("[data-slot=popover-positioner]")).toHaveAttribute(
      "data-side",
      "top",
    );
    host.remove();
  });

  it("Escape inside a Dialog closes the popover but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Popover>
            <PopoverTrigger>Open invite</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Invite people</PopoverTitle>
            </PopoverContent>
          </Popover>
        </DialogContent>
      </Dialog>,
    );
    const trigger = await screen.findByRole("button", { name: "Open invite" });
    await userEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Invite people" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Invite people" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("merges className last and forwards ref on PopoverContent", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Popover defaultOpen>
        <PopoverContent ref={ref} className="p-8 extra">
          <PopoverTitle>Title</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    const popup = await screen.findByRole("dialog");
    expect(ref.current).toBe(popup);
    expect(popup).toHaveClass("extra", "p-8");
    expect(popup).not.toHaveClass("p-4");
  });

  it("puts data-slot on every part", async () => {
    render(<Demo defaultOpen />);
    const popup = await screen.findByRole("dialog");
    expect(screen.getByRole("button", { name: "Invite", hidden: true })).toHaveAttribute(
      "data-slot",
      "popover-trigger",
    );
    expect(popup).toHaveAttribute("data-slot", "popover-content");
    expect(popup.closest("[data-slot=popover-positioner]")).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Invite people" })).toHaveAttribute(
      "data-slot",
      "popover-title",
    );
    expect(screen.getByText("They get an email with a link.")).toHaveAttribute(
      "data-slot",
      "popover-description",
    );
    expect(screen.getByRole("button", { name: "Send invite" })).toHaveAttribute(
      "data-slot",
      "popover-close",
    );
  });

  // The type checks run in npm run typecheck; Vitest itself does not check types.
  it("gives its children the payload of the trigger that opened it, with its type", async () => {
    render(
      <Popover<Member>>
        {({ payload }) => (
          <>
            <PopoverTrigger payload={ada}>Ada</PopoverTrigger>
            <PopoverTrigger payload={grace}>Grace</PopoverTrigger>
            <PopoverContent>
              {/* @ts-expect-error a Member has no phone, so the payload has its type */}
              <PopoverTitle title={payload?.phone}>{payload?.name}</PopoverTitle>
            </PopoverContent>
          </>
        )}
      </Popover>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Grace" }));
    expect(await screen.findByText("Grace Hopper")).toBeInTheDocument();
  });

  it("takes a Base UI handle, whose type its triggers and its children follow", async () => {
    const handle = BasePopover.createHandle<Member>();
    render(
      <>
        <MemberTrigger handle={handle} payload={ada}>
          Ada
        </MemberTrigger>
        <PopoverTrigger handle={handle} payload={grace}>
          Grace
        </PopoverTrigger>
        {/* @ts-expect-error the handle is for a Member, and this payload lacks its email */}
        <PopoverTrigger handle={handle} payload={{ name: "Ada Lovelace" }} />
        <MemberPopover handle={handle}>
          {({ payload }) => (
            <PopoverContent>
              <PopoverTitle>{payload?.email}</PopoverTitle>
            </PopoverContent>
          )}
        </MemberPopover>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Ada" }));
    expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
  });

  it("leaves the payload unknown when nothing names its type", () => {
    const props: PopoverProps = {
      // @ts-expect-error unknown until it is narrowed
      children: ({ payload }) => payload.name,
    };
    expect(props.children).toBeTypeOf("function");
  });

  it("takes a list in its description when that renders a div", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Popover defaultOpen>
        <PopoverContent>
          <PopoverTitle>Delete project</PopoverTitle>
          <PopoverDescription render={<div />}>
            <ul>
              <li>12 files</li>
            </ul>
          </PopoverDescription>
        </PopoverContent>
      </Popover>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Delete project" });
    expect(dialog).toHaveAccessibleDescription("12 files");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("They get an email");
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
