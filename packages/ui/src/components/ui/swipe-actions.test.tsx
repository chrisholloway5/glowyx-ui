import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SwipeAction,
  SwipeActions,
  SwipeActionsGroup,
  type SwipeActionsProps,
} from "./swipe-actions.js";

const onRead = vi.fn();
const onArchive = vi.fn();
const onDelete = vi.fn();

const Row = ({ label = "Message from Ana Silva", ...props }: Partial<SwipeActionsProps>) => (
  <SwipeActions
    data-testid="row"
    label={label}
    start={<SwipeAction label="Read" full onAction={onRead} />}
    end={
      <>
        <SwipeAction label="Archive" onAction={onArchive} />
        <SwipeAction label="Delete" tone="error" full onAction={onDelete} />
      </>
    }
    {...props}
  >
    {props.children ?? <a href="#ana">Ana Silva</a>}
  </SwipeActions>
);

/** A component of an app that draws two actions, and one that draws none today. */
const Two = () => (
  <>
    <SwipeAction label="Archive" />
    <SwipeAction label="Delete" />
  </>
);
const None = () => null;

const row = () => screen.getByTestId("row");
const more = (label = "Message from Ana Silva") =>
  screen.getByRole("button", { name: `Actions for ${label}` });
/** The buttons behind the row, also while they can't be reached. */
const behind = (side: string) =>
  within(row().querySelector(`[data-side=${side}]`) as HTMLElement).queryAllByRole("button", {
    hidden: true,
  });

/** A list whose rows go when they are archived. */
function Mail({ names = ["Ana", "Ben", "Chloé"] }) {
  const [mail, setMail] = useState(names);
  return (
    <SwipeActionsGroup>
      <ul>
        {mail.map((name) => (
          <SwipeActions
            key={name}
            render={<li />}
            label={name}
            end={
              <SwipeAction
                removes
                label="Archive"
                onAction={() => setMail((mail) => mail.filter((one) => one !== name))}
              />
            }
          >
            {name}
          </SwipeActions>
        ))}
      </ul>
    </SwipeActionsGroup>
  );
}

describe("SwipeActions", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it("draws the row with one button, and is accessible", async () => {
    render(<Row />);
    expect(screen.getAllByRole("button")).toEqual([more()]);
    expect(row()).not.toHaveAttribute("data-open");
    await expectNoA11yViolations(document.body);
  });

  it("keeps the hidden actions out of the way of Tab", async () => {
    const user = userEvent.setup();
    render(<Row />);
    for (const side of ["start", "end"]) {
      expect(row().querySelector(`[data-side=${side}]`)).toHaveAttribute("inert");
    }
    await user.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    await user.tab();
    expect(more()).toHaveFocus();
  });

  it("has every action in the menu of the button", async () => {
    const user = userEvent.setup();
    render(<Row />);
    await user.click(more());
    const menu = await screen.findByRole("menu", { name: "Actions for Message from Ana Silva" });
    const names = within(menu)
      .getAllByRole("menuitem")
      .map((item) => item.textContent);
    expect(names).toEqual(["Read", "Archive", "Delete"]);
    await user.click(within(menu).getByRole("menuitem", { name: "Archive" }));
    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(onArchive).toHaveBeenCalledWith();
    await waitFor(() => expect(more()).toHaveFocus());
  });

  it("opens the same menu with the right button, and leaves it to the browser if asked", async () => {
    const { rerender } = render(<Row />);
    expect(fireEvent.contextMenu(screen.getByRole("link"))).toBe(false);
    expect(await screen.findAllByRole("menuitem")).toHaveLength(3);
    rerender(<Row key="another" menu="button" />);
    expect(fireEvent.contextMenu(screen.getByRole("link"))).toBe(true);
    expect(more()).toBeInTheDocument();
    rerender(<Row key="none" menu={false} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("tells whoever holds it of an action, and closes", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Row defaultOpen="end" onOpenChange={onOpenChange} />);
    expect(row()).toHaveAttribute("data-open", "end");
    expect(behind("start")[0]?.closest("[inert]")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(null);
    expect(row()).not.toHaveAttribute("data-open");
    // What had the focus is out of reach now.
    expect(more()).toHaveFocus();
  });

  it("stays as its owner has it", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Row open="start" onOpenChange={onOpenChange} />);
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(null);
    expect(row()).toHaveAttribute("data-open", "start");
    rerender(<Row open={null} onOpenChange={onOpenChange} />);
    expect(row()).not.toHaveAttribute("data-open");
  });

  it("closes with Escape, and leaves the dialog around it open", () => {
    const outside = vi.fn();
    // biome-ignore lint/a11y/noStaticElementInteractions: it stands for a dialog that listens.
    render(<div onKeyDown={outside}>{<Row defaultOpen="end" />}</div>);
    act(() => screen.getByRole("link").focus());
    fireEvent.keyDown(screen.getByRole("link"), { key: "Escape" });
    expect(row()).not.toHaveAttribute("data-open");
    expect(outside).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("link"), { key: "Escape" });
    expect(outside).toHaveBeenCalledTimes(1);
  });

  it("closes when what holds it scrolls, and not when something else does", () => {
    render(
      <>
        <div data-testid="other" />
        <div data-testid="list">
          <Row defaultOpen="end" />
        </div>
      </>,
    );
    fireEvent.scroll(screen.getByTestId("other"));
    expect(row()).toHaveAttribute("data-open", "end");
    fireEvent.scroll(screen.getByTestId("list"));
    expect(row()).not.toHaveAttribute("data-open");
  });

  it("only closes when the open row is pressed, and does what is in it when it is closed", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <Row defaultOpen="end">
        <button type="button" onClick={onOpen}>
          Ana Silva
        </button>
      </Row>,
    );
    await user.click(screen.getByRole("button", { name: "Ana Silva" }));
    expect(onOpen).not.toHaveBeenCalled();
    expect(row()).not.toHaveAttribute("data-open");
    await user.click(screen.getByRole("button", { name: "Ana Silva" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("keeps the presses on its own buttons from the row's", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Row defaultOpen="end" onClick={onClick} />);
    await user.click(screen.getByRole("button", { name: "Archive" }));
    await user.click(more());
    await user.click(await screen.findByRole("menuitem", { name: "Read" }));
    expect(onRead).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("has one open row in a group", () => {
    const rows = (open: "end" | null) => (
      <SwipeActionsGroup>
        <Row data-testid="one" label="One" defaultOpen="end" />
        <Row data-testid="two" label="Two" open={open} />
      </SwipeActionsGroup>
    );
    const { rerender } = render(rows(null));
    expect(screen.getByTestId("one")).toHaveAttribute("data-open", "end");
    rerender(rows("end"));
    expect(screen.getByTestId("one")).not.toHaveAttribute("data-open");
    expect(screen.getByTestId("two")).toHaveAttribute("data-open", "end");
  });

  it("takes the settings of its group, unless it has its own", () => {
    render(
      <SwipeActionsGroup disabled menuLabel={(label) => `${label}: Aktionen`}>
        <Row label="Eins" />
        <Row label="Zwei" disabled={false} menuLabel={(label) => `Mehr zu ${label}`} />
      </SwipeActionsGroup>,
    );
    expect(screen.getByRole("button", { name: "Eins: Aktionen" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mehr zu Zwei" })).toBeEnabled();
  });

  it("hands the focus of a row that goes to the next one, and from the last to the one before", async () => {
    const user = userEvent.setup();
    render(<Mail />);
    const archive = async (name: string) => {
      await user.click(more(name));
      await user.click(await screen.findByRole("menuitem", { name: "Archive" }));
      await waitFor(() => expect(screen.queryByText(name)).toBeNull());
    };
    await archive("Ben");
    await waitFor(() => expect(more("Chloé")).toHaveFocus());
    await archive("Chloé");
    await waitFor(() => expect(more("Ana")).toHaveFocus());
  });

  it("leaves the focus where it is when another row goes", () => {
    const names = ["Ana", "Ben"];
    const rows = (shown: string[]) => (
      <SwipeActionsGroup>
        <input aria-label="Search" />
        {shown.map((name) => (
          <Row key={name} label={name} />
        ))}
      </SwipeActionsGroup>
    );
    const { rerender } = render(rows(names));
    act(() => screen.getByRole("textbox").focus());
    rerender(rows(["Ben"]));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("runs an action once whose row went while it was folding", async () => {
    const user = userEvent.setup();
    // Folds for ever, as far as this test is concerned.
    Element.prototype.animate = vi.fn(
      () => ({ finished: new Promise(() => {}), cancel: () => {} }) as unknown as Animation,
    );
    try {
      const actions = <SwipeAction removes label="Archive" onAction={onArchive} />;
      const { unmount } = render(<Row defaultOpen="end" end={actions} />);
      await user.click(screen.getByRole("button", { name: "Archive" }));
      await user.click(screen.getByRole("button", { name: "Archive" }));
      expect(onArchive).not.toHaveBeenCalled();
      unmount();
      expect(onArchive).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(Element.prototype, "animate");
    }
  });

  it("has no menu without actions, and none of what can't be chosen", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Row start={null} end={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(fireEvent.contextMenu(screen.getByRole("link"))).toBe(true);
    const actions = <SwipeAction disabled label="Archive" onAction={onArchive} />;
    rerender(<Row start={null} end={actions} />);
    await user.click(more());
    const item = await screen.findByRole("menuitem", { name: "Archive" });
    expect(item).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(item);
    expect(onArchive).not.toHaveBeenCalled();
  });

  it("counts the actions that a component of yours draws", () => {
    render(<Row defaultOpen="end" start={<None />} end={<Two />} />);
    const { style } = row().querySelector("[data-slot=swipe-actions-row]") as HTMLElement;
    expect(style.getPropertyValue("--swipe-end")).toBe("min(9rem, 80%)");
    expect(style.getPropertyValue("--swipe-start")).toBe("min(0rem, 80%)");
  });

  it("takes a ref, a className and another element", () => {
    const ref = createRef<HTMLElement>();
    const action = createRef<HTMLElement>();
    render(
      <ul>
        <SwipeActions
          ref={ref}
          render={<li />}
          label="Ana"
          className="rounded-xl"
          end={<SwipeAction ref={action} label="Archive" data-testid="archive" />}
        />
      </ul>,
    );
    expect(ref.current).toBe(screen.getByRole("listitem"));
    expect(ref.current).toHaveClass("rounded-xl");
    expect(action.current).toBe(screen.getByTestId("archive"));
  });

  it("draws an open row on a server", () => {
    const html = renderToString(<Row defaultOpen="end" />);
    expect(html).toContain('data-open="end"');
    expect(html).toContain("Ana Silva");
  });

  it("says where an action belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SwipeAction label="Archive" />)).toThrow("SwipeActions");
  });
});
