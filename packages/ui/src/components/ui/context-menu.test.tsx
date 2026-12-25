import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
} from "./menu.js";

function Demo({ onRename, subOpen }: { onRename?: () => void; subOpen?: boolean }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger>Q3 report.pdf</ContextMenuTrigger>
      <ContextMenuContent>
        <MenuItem>Open</MenuItem>
        <MenuItem onClick={onRename}>Rename</MenuItem>
        <MenuCheckboxItem closeOnClick={false}>Show hidden files</MenuCheckboxItem>
        <MenuSub defaultOpen={subOpen}>
          <MenuSubTrigger>Share</MenuSubTrigger>
          <MenuContent>
            <MenuItem>Email</MenuItem>
          </MenuContent>
        </MenuSub>
        <MenuSeparator />
        <MenuItem variant="destructive">Delete</MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function openAt(trigger: HTMLElement) {
  fireEvent.contextMenu(trigger, { clientX: 40, clientY: 50 });
}

describe("ContextMenu", () => {
  it("opens at the pointer on right-click and runs an item's action", async () => {
    const onRename = vi.fn();
    render(<Demo onRename={onRename} />);
    expect(screen.queryByRole("menu")).toBeNull();
    openAt(screen.getByText("Q3 report.pdf"));
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
    expect(onRename).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("takes Menu's checkbox items and submenus", async () => {
    render(<Demo />);
    openAt(screen.getByText("Q3 report.pdf"));
    const checkbox = await screen.findByRole("menuitemcheckbox", { name: "Show hidden files" });
    expect(checkbox).toHaveAttribute("aria-checked", "false");
    await userEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("aria-checked", "true");
    const share = screen.getByRole("menuitem", { name: "Share" });
    share.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(await screen.findAllByRole("menu")).toHaveLength(2);
    expect(await screen.findByRole("menuitem", { name: "Email" })).toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    render(<Demo />);
    openAt(screen.getByText("Q3 report.pdf"));
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("Escape inside a Dialog closes the context menu but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Files</DialogTitle>
          <Demo />
        </DialogContent>
      </Dialog>,
    );
    // A real right-click presses first, which focuses the dialog around the trigger.
    await userEvent.pointer({
      keys: "[MouseRight]",
      target: await screen.findByText("Q3 report.pdf"),
    });
    // The menu takes the focus in the next frame. Until then Escape still belongs to the dialog.
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    const dialog = screen.getByRole("dialog", { name: "Files" });
    expect(dialog).toBeInTheDocument();
    // The trigger is not focusable, so focus stays inside the dialog.
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });

  it("merges className last and forwards ref on ContextMenuContent", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ContextMenu>
        <ContextMenuTrigger>Area</ContextMenuTrigger>
        <ContextMenuContent ref={ref} className="p-8 extra">
          <MenuItem>Open</MenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    openAt(screen.getByText("Area"));
    const menu = await screen.findByRole("menu");
    expect(ref.current).toBe(menu);
    expect(menu).toHaveClass("extra", "p-8");
    expect(menu).not.toHaveClass("p-1");
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    render(
      <ContextMenu>
        <ContextMenuTrigger>Area</ContextMenuTrigger>
        <ContextMenuContent container={host} side="top">
          <MenuItem>Open</MenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    openAt(screen.getByText("Area"));
    const menu = await screen.findByRole("menu");
    expect(host.contains(menu)).toBe(true);
    expect(host.querySelector("[data-slot=context-menu-positioner]")).toHaveAttribute(
      "data-side",
      "top",
    );
    host.remove();
  });

  it("puts data-slot on every part, open", async () => {
    render(<Demo />);
    const trigger = screen.getByText("Q3 report.pdf");
    expect(trigger).toHaveAttribute("data-slot", "context-menu-trigger");
    openAt(trigger);
    const menu = await screen.findByRole("menu");
    expect(menu).toHaveAttribute("data-slot", "context-menu-content");
    expect(menu.closest("[data-slot=context-menu-positioner]")).not.toBeNull();
  });

  it("renders nothing on the server while closed", () => {
    const html = renderToString(<Demo />);
    expect(html).toContain("Q3 report.pdf");
    expect(html).not.toContain("Rename");
  });

  it("has no axe violations, closed and open", async () => {
    const { unmount } = render(<Demo />);
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Demo />);
    openAt(screen.getByText("Q3 report.pdf"));
    await screen.findByRole("menu");
    await expectNoA11yViolations(document.body);
  });
});
