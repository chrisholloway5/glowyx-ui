import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerIntersection } from "../../../test/observers.js";
import { Button } from "./button.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  FloatingCard,
  FloatingCardActions,
  FloatingCardClose,
  FloatingCardDescription,
  type FloatingCardProps,
  FloatingCardTitle,
} from "./floating-card.js";

let count = 0;

function News({ name = "Boards are here", ...props }: FloatingCardProps & { name?: string }) {
  return (
    <FloatingCard {...props}>
      <FloatingCardTitle>{name}</FloatingCardTitle>
      <FloatingCardDescription>See your work in columns.</FloatingCardDescription>
      <FloatingCardActions>
        <a href="#boards">Take a look</a>
      </FloatingCardActions>
      <FloatingCardClose />
    </FloatingCard>
  );
}

const card = (name = "Boards are here") => screen.queryByRole("region", { name });
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const cross = () => screen.getByRole("button", { name: "Dismiss" });

beforeEach(() => {
  count += 1;
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("FloatingCard, waiting", () => {
  it("comes by itself after the first 3 seconds, and takes no focus", async () => {
    const onOpenChange = vi.fn();
    render(
      <StrictMode>
        <button type="button">Save</button>
        <News onOpenChange={onOpenChange} />
      </StrictMode>,
    );
    screen.getByRole("button", { name: "Save" }).focus();
    await pass(2400);
    expect(card()).toBeNull();
    await pass(1200);
    expect(card()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
    expect(onOpenChange.mock.calls).toEqual([[true, { reason: "moment", event: undefined }]]);
  });

  it("says its title once, politely", async () => {
    render(<News />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await pass(3600);
    await pass(600);
    expect(screen.getByRole("status")).toHaveTextContent("Boards are here");
  });

  it("waits for the first of its moments", async () => {
    const end = createRef<HTMLParagraphElement>();
    render(
      <>
        <p ref={end}>The end</p>
        <News showAfter={{ seconds: 60, element: end }} />
      </>,
    );
    await pass(10_000);
    expect(card()).toBeNull();
    act(() => triggerIntersection(end.current as Element, true));
    await pass(600);
    expect(card()).toBeInTheDocument();
  });

  it("comes when enough of the page has gone by", async () => {
    const page = document.documentElement;
    vi.spyOn(page, "scrollHeight", "get").mockReturnValue(window.innerHeight + 1000);
    page.scrollTop = 400;
    render(<News showAfter={{ scrolled: 0.5 }} />);
    await pass(9000);
    expect(card()).toBeNull();
    page.scrollTop = 500;
    await pass(600);
    expect(card()).toBeInTheDocument();
    page.scrollTop = 0;
  });

  it("doesn't come while somebody writes or a dialog is open", async () => {
    const page = (dialog: boolean) => (
      <>
        <input aria-label="Name" />
        {dialog && <div role="dialog" aria-label="Delete?" />}
        <News />
      </>
    );
    const { rerender } = render(page(false));
    const field = screen.getByRole("textbox");
    act(() => field.focus());
    await pass(9000);
    expect(card()).toBeNull();
    rerender(page(true));
    act(() => field.blur());
    await pass(3000);
    expect(card()).toBeNull();
    rerender(page(false));
    await pass(600);
    expect(card()).toBeInTheDocument();
  });

  it("is the only one: a second doesn't come when the first is closed", async () => {
    render(
      <>
        <News />
        <News name="A webinar" />
      </>,
    );
    await pass(4000);
    expect(screen.getAllByRole("region")).toHaveLength(1);
    fireEvent.click(cross());
    await pass(60_000);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("lets another come on the next page", async () => {
    const { unmount } = render(<News />);
    await pass(4000);
    unmount();
    render(<News name="A webinar" />);
    await pass(600);
    expect(card("A webinar")).toBeInTheDocument();
  });

  it("comes at the end of a page that stops between two pixels", async () => {
    const page = document.documentElement;
    vi.spyOn(page, "scrollHeight", "get").mockReturnValue(window.innerHeight + 1000);
    page.scrollTop = 999.4;
    render(<News showAfter={{ scrolled: 1 }} />);
    await pass(4000);
    expect(card()).toBeInTheDocument();
    page.scrollTop = 0;
  });

  it("isn't held back by a dialog that waits in the page unseen", async () => {
    const dialog = document.body.appendChild(document.createElement("div"));
    dialog.role = "dialog";
    dialog.checkVisibility = () => false;
    render(<News />);
    await pass(4000);
    dialog.remove();
    expect(card()).toBeInTheDocument();
  });

  it("never comes by itself with defaultOpen={false}", async () => {
    render(<News defaultOpen={false} />);
    await pass(9000);
    expect(card()).toBeNull();
  });
});

describe("FloatingCard, closing", () => {
  it("isn't drawn on the next page once it was closed, until another version", async () => {
    const props = { defaultOpen: true, rememberAs: `news-${count}` };
    const first = render(<News {...props} version={1} />);
    fireEvent.click(cross());
    await pass(0);
    expect(card()).toBeNull();
    await pass(300);
    first.unmount();
    const second = render(<News {...props} version={1} />);
    await pass(9000);
    expect(card()).toBeNull();
    second.unmount();
    render(<News {...props} version={2} />);
    expect(card()).toBeInTheDocument();
  });

  it("isn't in a server's HTML when it may have been closed", () => {
    expect(renderToString(<News defaultOpen />)).toContain("Boards are here");
    expect(renderToString(<News defaultOpen rememberAs="n" />)).not.toContain("Boards are here");
  });

  it("closes on Escape only from inside, and gives the focus back", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <>
        <button type="button">Save</button>
        <News defaultOpen onOpenChange={onOpenChange} />
      </>,
    );
    await user.tab();
    await user.keyboard("{Escape}");
    expect(card()).toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
    await vi.waitFor(() => expect(card()).toBeNull());
  });

  it("stays when a link in it is pressed, unless closeOnAction is set", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<News defaultOpen onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("link"));
    expect(onOpenChange).not.toHaveBeenCalled();
    rerender(<News defaultOpen closeOnAction onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("link"));
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "action-press" }),
    );
  });

  it("stays when the button pressed in it is still at work", () => {
    const onOpenChange = vi.fn();
    render(
      <FloatingCard defaultOpen closeOnAction label="News" onOpenChange={onOpenChange}>
        <FloatingCardActions>
          <Button loading>Save</Button>
        </FloatingCardActions>
      </FloatingCard>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("closes alone on Escape, and not the dialog around it", async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Boards</DialogTitle>
          <News defaultOpen strategy="absolute" />
        </DialogContent>
      </Dialog>,
    );
    // The dialog takes the focus in its first frame.
    await pass(100);
    act(() => screen.getByRole("link").focus());
    fireEvent.keyDown(screen.getByRole("link"), { key: "Escape" });
    await pass(1000);
    expect(card()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledOnce();
  });

  it("follows open, and asks before it closes", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<News open={false} onOpenChange={onOpenChange} />);
    await pass(9000);
    expect(card()).toBeNull();
    rerender(<News open onOpenChange={onOpenChange} />);
    fireEvent.click(cross());
    await pass(300);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(card()).toBeInTheDocument();
    rerender(<News open={false} onOpenChange={onOpenChange} />);
    await pass(0);
    expect(card()).toBeNull();
  });
});

describe("FloatingCard, its parts", () => {
  it("is named by its title, one with an id of its own, or label", () => {
    const { rerender } = render(
      <FloatingCard defaultOpen>
        <FloatingCardTitle id="mine">Boards</FloatingCardTitle>
      </FloatingCard>,
    );
    expect(card("Boards")).toHaveAttribute("aria-labelledby", "mine");
    rerender(<FloatingCard defaultOpen label="News" />);
    expect(card("News")).toBeInTheDocument();
  });

  it("passes on the ref, className, style and handlers", () => {
    const ref = createRef<HTMLElement>();
    const onKeyDown = vi.fn();
    render(
      <FloatingCard
        defaultOpen
        ref={ref}
        className="w-96"
        style={{ zIndex: 3 }}
        onKeyDown={onKeyDown}
      >
        <FloatingCardTitle>Boards are here</FloatingCardTitle>
        <FloatingCardClose />
      </FloatingCard>,
    );
    expect(ref.current).toBe(card());
    expect(ref.current).toHaveClass("w-96");
    expect(ref.current).toHaveStyle({ zIndex: 3 });
    fireEvent.keyDown(cross(), { key: "a" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(<News defaultOpen />);
    await expectNoA11yViolations(container);
  });

  it("says which part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<FloatingCardClose />)).toThrow("must be inside a FloatingCard");
  });
});
