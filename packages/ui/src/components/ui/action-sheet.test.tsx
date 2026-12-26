import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { FileIcon, PencilIcon } from "lucide-react";
import {
  type AnchorHTMLAttributes,
  createRef,
  forwardRef,
  type MouseEvent,
  StrictMode,
  useState,
} from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents, referenceTo } from "../../../test/from-server.js";
import {
  ActionSheet,
  ActionSheetCancel,
  type ActionSheetChangeDetails,
  ActionSheetCheckboxItem,
  ActionSheetContent,
  type ActionSheetContentProps,
  ActionSheetGroup,
  ActionSheetGroupLabel,
  ActionSheetHeader,
  ActionSheetItem,
  ActionSheetLinkItem,
  type ActionSheetProps,
  ActionSheetRadioGroup,
  ActionSheetRadioItem,
  ActionSheetSeparator,
  ActionSheetTrigger,
} from "./action-sheet.js";
import { Button } from "./button.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";

let wide = false;
const listeners = new Set<() => void>();
const setWide = (next: boolean) =>
  act(() => {
    wide = next;
    for (const listener of [...listeners]) listener();
  });

beforeEach(() => {
  wide = false;
  listeners.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    get matches() {
      return query.includes("min-width") && wide;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type ActionsProps = ActionSheetProps & { content?: ActionSheetContentProps };

function Actions({ children, content, ...props }: ActionsProps) {
  return (
    <ActionSheet {...props}>
      <ActionSheetTrigger render={<Button />}>More</ActionSheetTrigger>
      <ActionSheetContent {...content}>{children}</ActionSheetContent>
    </ActionSheet>
  );
}

const trigger = () => screen.getByRole("button", { name: "More", hidden: true });
/** Opens it, and gives back the menu or the sheet. */
const open = async () => {
  await userEvent.click(trigger());
  return screen.findByRole(wide ? "menu" : "dialog");
};
const gone = () =>
  waitFor(() => {
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
const press = (name: string) => userEvent.click(screen.getByText(name));
const forms = [
  ["menu", true],
  ["sheet", false],
] as const;

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { onFollow?: () => void };

/** It stands in for a router's. */
const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href = "", onFollow, onClick, ...props },
  ref,
) {
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        onFollow?.();
      }}
    />
  );
});

/** An item that opens a dialog. */
function Renaming({ opensDialog, onOpen }: { opensDialog: boolean; onOpen: () => void }) {
  const [isRenaming, setRenaming] = useState(false);
  return (
    <>
      <Actions>
        <ActionSheetItem
          opensDialog={opensDialog}
          onClick={() => {
            onOpen();
            setRenaming(true);
          }}
        >
          Rename
        </ActionSheetItem>
      </Actions>
      <Dialog open={isRenaming} onOpenChange={setRenaming}>
        <DialogContent>
          <DialogTitle>Rename the file</DialogTitle>
          <input aria-label="Name" />
        </DialogContent>
      </Dialog>
    </>
  );
}

const file = (
  <ActionSheetHeader icon={<FileIcon data-testid="picture" />} description="PDF, 2.4 MB">
    Report.pdf
  </ActionSheetHeader>
);

describe("ActionSheet", () => {
  it("is a menu on a wide screen, without a header and a cancel button", async () => {
    wide = true;
    render(
      <Actions>
        {file}
        <ActionSheetItem icon={<PencilIcon />}>Rename</ActionSheetItem>
        <ActionSheetLinkItem href="/versions">Versions</ActionSheetLinkItem>
        <ActionSheetCancel />
      </Actions>,
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    const menu = await open();
    expect(menu).toHaveAttribute("data-mode", "menu");
    expect(menu).toHaveAccessibleName("More");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", menu.id);
    expect(menu).toHaveTextContent(/^RenameVersions$/);
    // It is Menu, down to its parts.
    expect([...menu.children].map((part) => (part as HTMLElement).dataset.slot)).toEqual([
      "menu-item",
      "menu-link-item",
    ]);
    expect(screen.getByRole("menuitem", { name: "Rename" }).firstElementChild?.tagName).toBe("svg");
  });

  it("is a sheet on a narrow one, named by its header", async () => {
    render(
      <Actions>
        <ActionSheetItem icon={<PencilIcon />}>Rename</ActionSheetItem>
        <ActionSheetLinkItem href="/versions">Versions</ActionSheetLinkItem>
        <ActionSheetCancel />
        {file}
      </Actions>,
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    const sheet = await open();
    expect(sheet).toHaveAttribute("data-mode", "sheet");
    expect(sheet).toHaveAccessibleName("Report.pdf");
    expect(sheet).toHaveAccessibleDescription("PDF, 2.4 MB");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", sheet.id);
    await waitFor(() => expect(sheet).toHaveFocus());
    // Wherever they were written, the header and the button stay outside of what scrolls.
    expect([...sheet.children].map((part) => (part as HTMLElement).dataset.slot)).toEqual([
      "bottom-sheet-handle",
      "bottom-sheet-header",
      "bottom-sheet-body",
      "bottom-sheet-footer",
    ]);
    expect(sheet.querySelector("[data-slot=bottom-sheet-body]")).toHaveTextContent(
      /^Rename Versions$/,
    );
    const named = screen.getAllByRole("button").map((button) => button.textContent?.trim());
    expect(named).toEqual(["", "Rename", "Cancel"]);
    expect(screen.getByRole("link", { name: "Versions" })).toHaveAttribute("href", "/versions");
    // Tab goes from one to the next.
    screen.getByRole("button", { name: "Rename" }).focus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Versions" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("takes the trigger's name without a header, or one of its own", async () => {
    const { rerender } = render(
      <Actions>
        <ActionSheetItem>Rename</ActionSheetItem>
      </Actions>,
    );
    expect(await open()).toHaveAccessibleName("More");
    rerender(
      <Actions content={{ "aria-label": "About the report" }}>
        <ActionSheetItem>Rename</ActionSheetItem>
      </Actions>,
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName("About the report");
  });

  it("says in development that a sheet has no name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(
      <ActionSheet defaultOpen>
        <ActionSheetContent>
          <ActionSheetItem>Rename</ActionSheetItem>
        </ActionSheetContent>
      </ActionSheet>,
    );
    await screen.findByRole("dialog");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs an ActionSheetHeader"));
    warn.mockClear();
    rerender(
      <Actions key="with a trigger" defaultOpen forceMode="sheet">
        <ActionSheetItem>Rename</ActionSheetItem>
      </Actions>,
    );
    await screen.findByRole("dialog", { name: "More" });
    expect(warn).not.toHaveBeenCalled();
  });

  it("stays what it is while it is open, and takes the other form the next time", async () => {
    render(
      <Actions>
        <ActionSheetItem>Rename</ActionSheetItem>
      </Actions>,
    );
    const button = trigger();
    const sheet = await open();
    setWide(true);
    expect(screen.getByRole("dialog")).toBe(sheet);
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(trigger()).toBe(button);
    await userEvent.click(trigger());
    const menu = await screen.findByRole("menu");
    setWide(false);
    expect(screen.getByRole("menu")).toBe(menu);
  });

  it("takes a media query of its own, or one form for every screen", async () => {
    const asked: string[] = [];
    vi.stubGlobal("matchMedia", (query: string) => {
      asked.push(query);
      return { matches: true, addEventListener: () => {}, removeEventListener: () => {} };
    });
    const { rerender } = render(
      <Actions breakpoint="(min-width: 64rem)" defaultOpen>
        <ActionSheetItem>Rename</ActionSheetItem>
      </Actions>,
    );
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(asked).toContain("(min-width: 64rem)");
    rerender(
      <Actions key="forced" forceMode="sheet" defaultOpen>
        <ActionSheetItem>Rename</ActionSheetItem>
      </Actions>,
    );
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-mode", "sheet");
  });

  describe.each(forms)("as a %s", (form, isWide) => {
    beforeEach(() => {
      wide = isWide;
    });

    it("opens with a handler of the page's on its trigger, too", async () => {
      const onRow = vi.fn();
      const own = { onClick: vi.fn((event: MouseEvent) => event.stopPropagation()) };
      render(
        // biome-ignore lint/a11y: a row that can be pressed, as lists of files have
        <div onClick={onRow}>
          <ActionSheet>
            <ActionSheetTrigger className="ms-2" {...own}>
              More
            </ActionSheetTrigger>
            <ActionSheetContent>
              <ActionSheetItem>Rename</ActionSheetItem>
            </ActionSheetContent>
          </ActionSheet>
        </div>,
      );
      expect(await open()).toHaveAttribute("data-mode", form);
      expect(own.onClick).toHaveBeenCalledTimes(1);
      expect(onRow).not.toHaveBeenCalled();
      expect(trigger()).toHaveClass("ms-2");
      expect(trigger()).toHaveAttribute("data-slot", "action-sheet-trigger");
    });

    it("runs an item once and closes, unless the item keeps it open", async () => {
      const onRename = vi.fn();
      const onCopy = vi.fn();
      const onOpenChange = vi.fn();
      render(
        <Actions onOpenChange={onOpenChange}>
          <ActionSheetItem onClick={onRename}>Rename</ActionSheetItem>
          <ActionSheetItem closeOnClick={false} onClick={onCopy}>
            Copy
          </ActionSheetItem>
        </Actions>,
      );
      await open();
      await press("Copy");
      expect(onCopy).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Copy")).toBeInTheDocument();
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      await press("Rename");
      expect(onRename).toHaveBeenCalledTimes(1);
      expect(onRename).toHaveBeenCalledWith(expect.objectContaining({ type: "click" }));
      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: "item-press" }),
      );
      await gone();
      await waitFor(() => expect(trigger()).toHaveFocus());
    });

    it("asks its owner, who may keep it open", async () => {
      const onClick = vi.fn();
      const onOpenChange = vi.fn((next: boolean, details: ActionSheetChangeDetails) => {
        if (!next) details.cancel();
      });
      render(
        <Actions onOpenChange={onOpenChange}>
          <ActionSheetItem onClick={onClick}>Rename</ActionSheetItem>
        </Actions>,
      );
      const box = await open();
      await press("Rename");
      expect(onClick).toHaveBeenCalledTimes(1);
      await userEvent.keyboard("{Escape}");
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: "escape-key" }),
      );
      expect(screen.getByRole(isWide ? "menu" : "dialog")).toBe(box);
    });

    it("can be read but not pressed where an item is disabled", async () => {
      const onClick = vi.fn();
      const onCheckedChange = vi.fn();
      const onValueChange = vi.fn();
      render(
        <Actions>
          <ActionSheetItem disabled onClick={onClick}>
            Rename
          </ActionSheetItem>
          <ActionSheetCheckboxItem disabled onCheckedChange={onCheckedChange}>
            Pinned
          </ActionSheetCheckboxItem>
          <ActionSheetRadioGroup onValueChange={onValueChange}>
            <ActionSheetRadioItem disabled value="name" closeOnClick>
              Name
            </ActionSheetRadioItem>
          </ActionSheetRadioGroup>
        </Actions>,
      );
      await open();
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      for (const name of ["Rename", "Pinned", "Name"]) {
        const item = screen.getByText(name).closest("[aria-disabled]") as HTMLElement;
        expect(item).toHaveAttribute("aria-disabled", "true");
        await user.click(item);
      }
      const rename = screen.getByText("Rename").closest<HTMLElement>("[aria-disabled]");
      act(() => rename?.focus());
      expect(rename).toHaveFocus();
      await userEvent.keyboard("{Enter} ");
      expect(onClick).not.toHaveBeenCalled();
      expect(onCheckedChange).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByText("Rename")).toBeInTheDocument();
    });

    it("ticks a box and stays open", async () => {
      const onCheckedChange = vi.fn();
      const role = isWide ? "menuitemcheckbox" : "checkbox";
      render(
        <Actions>
          <ActionSheetCheckboxItem defaultChecked onCheckedChange={onCheckedChange}>
            Pinned
          </ActionSheetCheckboxItem>
          <ActionSheetCheckboxItem
            onCheckedChange={(_, details) => {
              details.cancel();
            }}
          >
            Locked
          </ActionSheetCheckboxItem>
          <ActionSheetCheckboxItem closeOnClick>Muted</ActionSheetCheckboxItem>
        </Actions>,
      );
      await open();
      const pinned = screen.getByRole(role, { name: "Pinned" });
      expect(pinned).toHaveAttribute("aria-checked", "true");
      await press("Pinned");
      expect(pinned).toHaveAttribute("aria-checked", "false");
      expect(onCheckedChange).toHaveBeenCalledTimes(1);
      expect(onCheckedChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({ reason: "item-press" }),
      );
      await press("Locked");
      expect(screen.getByRole(role, { name: "Locked" })).toHaveAttribute("aria-checked", "false");
      await press("Muted");
      await gone();
    });

    it("leaves what is ticked and chosen to its owner", async () => {
      const onCheckedChange = vi.fn();
      const onValueChange = vi.fn();
      render(
        <Actions>
          <ActionSheetCheckboxItem checked onCheckedChange={onCheckedChange}>
            Pinned
          </ActionSheetCheckboxItem>
          <ActionSheetRadioGroup value="name" onValueChange={onValueChange}>
            <ActionSheetRadioItem value="name">Name</ActionSheetRadioItem>
            <ActionSheetRadioItem value="date">Date</ActionSheetRadioItem>
          </ActionSheetRadioGroup>
        </Actions>,
      );
      await open();
      await press("Pinned");
      await press("Date");
      expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
      expect(onValueChange).toHaveBeenCalledWith("date", expect.anything());
      const checked = (name: string) =>
        screen.getByText(name).closest("[aria-checked]")?.getAttribute("aria-checked");
      expect([checked("Pinned"), checked("Name"), checked("Date")]).toEqual([
        "true",
        "true",
        "false",
      ]);
    });

    it("holds one choice, named by its label, and stays open", async () => {
      const onValueChange = vi.fn();
      render(
        <Actions>
          <ActionSheetRadioGroup<string> defaultValue="name" onValueChange={onValueChange}>
            <ActionSheetGroupLabel>Sort by</ActionSheetGroupLabel>
            <ActionSheetRadioItem value="name">Name</ActionSheetRadioItem>
            <ActionSheetRadioItem value="date" description="The newest first">
              Date
            </ActionSheetRadioItem>
            <ActionSheetRadioItem value="size" closeOnClick>
              Size
            </ActionSheetRadioItem>
          </ActionSheetRadioGroup>
        </Actions>,
      );
      await open();
      const group = screen.getByRole(isWide ? "group" : "radiogroup", { name: "Sort by" });
      expect(group).toBeInTheDocument();
      const role = isWide ? "menuitemradio" : "radio";
      expect(screen.getByRole(role, { name: "Name" })).toHaveAttribute("aria-checked", "true");
      const date = screen.getByRole(role, { name: "Date The newest first" });
      await press("Date");
      expect(date).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole(role, { name: "Name" })).toHaveAttribute("aria-checked", "false");
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledWith("date", expect.anything());
      await press("Size");
      expect(onValueChange).toHaveBeenLastCalledWith("size", expect.anything());
      await gone();
    });

    it("follows a link, and closes over the new page", async () => {
      const onClick = vi.fn();
      const onFollow = vi.fn();
      const ref = createRef<HTMLAnchorElement>();
      render(
        <Actions>
          <ActionSheetLinkItem
            ref={ref}
            onClick={onClick}
            render={<Link href="/versions" onFollow={onFollow} />}
          >
            Versions
          </ActionSheetLinkItem>
        </Actions>,
      );
      await open();
      const link = screen.getByRole(isWide ? "menuitem" : "link", { name: "Versions" });
      expect(link).toHaveAttribute("href", "/versions");
      expect(ref.current).toBe(link);
      await userEvent.click(link);
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onFollow).toHaveBeenCalledTimes(1);
      await gone();
    });

    it("names a group, and says what it was given besides", async () => {
      const refs = {
        content: createRef<HTMLDivElement>(),
        item: createRef<HTMLElement>(),
        box: createRef<HTMLElement>(),
        group: createRef<HTMLDivElement>(),
        label: createRef<HTMLDivElement>(),
        line: createRef<HTMLDivElement>(),
        radios: createRef<HTMLDivElement>(),
        radio: createRef<HTMLElement>(),
      };
      const own = { className: "opacity-70", title: "Mine" };
      render(
        <ActionSheet>
          <ActionSheetTrigger>More</ActionSheetTrigger>
          <ActionSheetContent ref={refs.content} {...own}>
            <ActionSheetGroup ref={refs.group} {...own}>
              <ActionSheetGroupLabel ref={refs.label} {...own}>
                File
              </ActionSheetGroupLabel>
              <ActionSheetItem ref={refs.item} {...own}>
                Rename
              </ActionSheetItem>
              <ActionSheetCheckboxItem ref={refs.box} {...own}>
                Pinned
              </ActionSheetCheckboxItem>
            </ActionSheetGroup>
            <ActionSheetSeparator ref={refs.line} {...own} />
            <ActionSheetRadioGroup ref={refs.radios} {...own}>
              <ActionSheetRadioItem ref={refs.radio} {...own} value="a">
                Name
              </ActionSheetRadioItem>
            </ActionSheetRadioGroup>
          </ActionSheetContent>
        </ActionSheet>,
      );
      await open();
      expect(screen.getByRole("group", { name: "File" })).toBe(refs.group.current);
      expect(screen.getByRole("separator")).toBe(refs.line.current);
      for (const [name, ref] of Object.entries(refs)) {
        expect(ref.current, name).toHaveClass("opacity-70");
        expect(ref.current, name).toHaveAttribute("title", "Mine");
        expect(ref.current, name).toHaveAttribute("data-slot");
      }
    });

    it("has no axe violations", async () => {
      render(
        <Actions>
          {file}
          <ActionSheetItem icon={<PencilIcon />}>Rename</ActionSheetItem>
          <ActionSheetItem disabled description="Only the owner can.">
            Move
          </ActionSheetItem>
          <ActionSheetLinkItem href="/versions">Versions</ActionSheetLinkItem>
          <ActionSheetSeparator />
          <ActionSheetGroup>
            <ActionSheetGroupLabel>Show</ActionSheetGroupLabel>
            <ActionSheetCheckboxItem defaultChecked>Hidden files</ActionSheetCheckboxItem>
          </ActionSheetGroup>
          <ActionSheetRadioGroup defaultValue="name">
            <ActionSheetGroupLabel>Sort by</ActionSheetGroupLabel>
            <ActionSheetRadioItem value="name">Name</ActionSheetRadioItem>
            <ActionSheetRadioItem value="date">Date</ActionSheetRadioItem>
          </ActionSheetRadioGroup>
          <ActionSheetItem variant="destructive">Delete</ActionSheetItem>
          <ActionSheetCancel />
        </Actions>,
      );
      await open();
      await expectNoA11yViolations(document.body);
    });

    it("wakes up open, from a page that a server drew", async () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const page = (
        <StrictMode>
          <Actions defaultOpen>
            <ActionSheetItem>Rename</ActionSheetItem>
          </Actions>
        </StrictMode>
      );
      const box = document.body.appendChild(document.createElement("div"));
      box.innerHTML = renderToString(page);
      expect(box).toHaveTextContent(/^More$/);
      const onRecoverableError = vi.fn();
      const root = await act(async () => hydrateRoot(box, page, { onRecoverableError }));
      const opened = await screen.findByRole(isWide ? "menu" : "dialog", { name: "More" });
      expect(opened).toHaveAttribute("data-mode", form);
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
      act(() => root.unmount());
      box.remove();
    });

    it("hands the focus on to a dialog that an item opens, and gets it back", async () => {
      const seen: (string | undefined)[] = [];
      const onOpen = () =>
        seen.push(document.querySelector<HTMLElement>("[data-mode]")?.dataset.mode);
      const { rerender } = render(<Renaming opensDialog onOpen={onOpen} />);
      for (const opensDialog of [true, false]) {
        rerender(<Renaming opensDialog={opensDialog} onOpen={onOpen} />);
        await open();
        const item = screen.getByRole(isWide ? "menuitem" : "button", { name: "Rename" });
        if (opensDialog) expect(item).toHaveAttribute("aria-haspopup", "dialog");
        else expect(item).not.toHaveAttribute("aria-haspopup");
        await press("Rename");
        const dialog = await screen.findByRole("dialog", { name: "Rename the file" });
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
        await waitFor(() => expect(document.querySelector("[data-mode]")).toBeNull());
        await userEvent.keyboard("{Escape}");
        await gone();
        await waitFor(() => expect(trigger()).toHaveFocus());
      }
      // The sheet had gone when the first one ran. A menu has nothing to wait for.
      expect(seen).toEqual(isWide ? ["menu", "menu"] : [undefined, "sheet"]);
    });
  });

  it("runs an item that would wait at once where the sheet stays open", async () => {
    const onClick = vi.fn();
    render(
      <Actions open onOpenChange={(_, details) => details.cancel()}>
        <ActionSheetItem opensDialog onClick={onClick}>
          Rename
        </ActionSheetItem>
        <ActionSheetItem opensDialog closeOnClick={false} onClick={onClick}>
          Move
        </ActionSheetItem>
      </Actions>,
    );
    await screen.findByRole("dialog");
    await press("Rename");
    expect(onClick).toHaveBeenCalledTimes(1);
    await press("Move");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("forgets what waited when the sheet has stayed open and goes for another reason", async () => {
    const onClick = vi.fn();
    const item = (
      <ActionSheetItem opensDialog onClick={onClick}>
        Rename
      </ActionSheetItem>
    );
    // An owner who takes no notice, and doesn't say so.
    const { rerender } = render(<Actions open>{item}</Actions>);
    await screen.findByRole("dialog");
    await press("Rename");
    await userEvent.keyboard("{Escape}");
    rerender(<Actions open={false}>{item}</Actions>);
    await gone();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("does nothing on a second press while it is on its way out", async () => {
    const onClick = vi.fn();
    render(
      <Actions>
        <ActionSheetItem onClick={onClick}>Rename</ActionSheetItem>
      </Actions>,
    );
    await open();
    const item = screen.getByRole("button", { name: "Rename" });
    act(() => {
      item.click();
    });
    act(() => {
      item.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    await gone();
  });

  it("follows no link on a second press, when its handler hears nothing any more", async () => {
    const go = vi.fn();
    render(
      <Actions>
        <ActionSheetLinkItem
          href="/versions"
          onClick={(event) => {
            event.preventDefault();
            go();
          }}
        >
          Versions
        </ActionSheetLinkItem>
      </Actions>,
    );
    await open();
    const link = screen.getByRole("link", { name: "Versions" });
    // `false` says that the browser stays on the page.
    expect(fireEvent.click(link)).toBe(false);
    expect(fireEvent.click(link)).toBe(false);
    expect(go).toHaveBeenCalledTimes(1);
    await gone();
  });

  it("moves the choice with the arrow keys, which never close it", async () => {
    const onValueChange = vi.fn();
    render(
      <Actions>
        <ActionSheetRadioGroup defaultValue="name" onValueChange={onValueChange}>
          <ActionSheetRadioItem closeOnClick value="name">
            Name
          </ActionSheetRadioItem>
          <ActionSheetRadioItem closeOnClick value="date">
            Date
          </ActionSheetRadioItem>
        </ActionSheetRadioGroup>
      </Actions>,
    );
    await open();
    act(() => screen.getByRole("radio", { name: "Name" }).focus());
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("radio", { name: "Date" })).toBeChecked());
    expect(onValueChange).toHaveBeenCalledWith("date", expect.anything());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("says what its handle and its last button do in the words of the page", async () => {
    const onClick = vi.fn();
    render(
      <Actions content={{ closeLabel: "Schließen" }}>
        <ActionSheetItem>Umbenennen</ActionSheetItem>
        <ActionSheetCancel onClick={onClick} className="opacity-70">
          Abbrechen
        </ActionSheetCancel>
      </Actions>,
    );
    await open();
    expect(screen.getByRole("button", { name: "Schließen" })).toBeInTheDocument();
    const cancel = screen.getByRole("button", { name: "Abbrechen" });
    expect(cancel).toHaveClass("opacity-70", "w-full");
    expect(cancel).toHaveAttribute("data-slot", "action-sheet-cancel");
    await userEvent.click(cancel);
    expect(onClick).toHaveBeenCalledTimes(1);
    await gone();
  });

  it("takes its trigger out of use while there is nothing to do", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const empty = (
      <>
        <ActionSheetGroupLabel>File</ActionSheetGroupLabel>
        {false}
        {[].map(() => null)}
      </>
    );
    const { rerender } = render(
      <Actions>
        {file}
        <ActionSheetGroup>{empty}</ActionSheetGroup>
        <ActionSheetSeparator />
        <ActionSheetCancel />
      </Actions>,
    );
    expect(trigger()).toBeDisabled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("has no items"));
    rerender(
      <Actions>
        {file}
        <ActionSheetGroup>
          <ActionSheetGroupLabel>File</ActionSheetGroupLabel>
          <ActionSheetItem>Rename</ActionSheetItem>
        </ActionSheetGroup>
        <ActionSheetCancel />
      </Actions>,
    );
    expect(trigger()).toBeEnabled();
    expect(await open()).toBeInTheDocument();
  });

  it.runIf(hasServerComponents)(
    "knows its parts when a server component hands them over",
    async () => {
      const Header = referenceTo(ActionSheetHeader);
      const Cancel = referenceTo(ActionSheetCancel);
      const parts = [
        await fromServer(<Header key="header">Report.pdf</Header>),
        await fromServer(<ActionSheetItem key="item">Rename</ActionSheetItem>),
        await fromServer(<Cancel key="cancel" />),
      ];
      render(<Actions>{parts}</Actions>);
      const sheet = await open();
      expect(sheet).toHaveAccessibleName("Report.pdf");
      expect([...sheet.children].map((part) => (part as HTMLElement).dataset.slot)).toEqual([
        "bottom-sheet-handle",
        "bottom-sheet-header",
        "bottom-sheet-body",
        "bottom-sheet-footer",
      ]);
    },
  );
});
