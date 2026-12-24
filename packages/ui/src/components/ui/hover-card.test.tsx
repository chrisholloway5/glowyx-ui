import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Avatar, AvatarFallback } from "./avatar.js";
import { Button } from "./button.js";
import {
  HoverCard,
  HoverCardActions,
  HoverCardContent,
  type HoverCardContentProps,
  HoverCardFacts,
  HoverCardGroup,
  HoverCardHeader,
  HoverCardMedia,
  type HoverCardProps,
  HoverCardTrigger,
} from "./hover-card.js";

interface Person {
  name: string;
  role: string;
}
const mara: Person = { name: "Mara Lindqvist", role: "Product designer" };

/** A promise that is settled from outside. */
function later<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function Demo(props: HoverCardProps) {
  return (
    <HoverCard openDelay={0} closeDelay={0} {...props}>
      <HoverCardTrigger>@mara</HoverCardTrigger>
      <HoverCardContent>
        <HoverCardMedia />
        <HoverCardHeader
          avatar={
            <Avatar>
              <AvatarFallback>ML</AvatarFallback>
            </Avatar>
          }
          name="Mara Lindqvist"
          description="Product designer"
        />
        <HoverCardFacts items={[{ label: "Team", value: "Growth" }]} />
        <HoverCardActions>
          <Button size="sm">Follow</Button>
        </HoverCardActions>
      </HoverCardContent>
    </HoverCard>
  );
}

function Loading({
  content,
  ...props
}: HoverCardProps & { content?: Partial<HoverCardContentProps<Person>> }) {
  return (
    <HoverCard openDelay={0} closeDelay={0} {...props}>
      <HoverCardTrigger>@mara</HoverCardTrigger>
      <HoverCardContent {...content}>
        {content?.children ??
          ((person: Person) => <HoverCardHeader name={person.name} description={person.role} />)}
      </HoverCardContent>
    </HoverCard>
  );
}

const trigger = (name = "@mara") => screen.getByRole("button", { name });
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

afterEach(() => vi.useRealTimers());

describe("HoverCard", () => {
  it("opens on hover without moving the focus, and closes when the pointer leaves", async () => {
    const onOpenChange = vi.fn();
    render(<Demo onOpenChange={onOpenChange} />);
    await userEvent.hover(trigger());
    const card = await screen.findByRole("dialog", { name: "Mara Lindqvist" });
    expect(card).toHaveAccessibleDescription("Product designer");
    expect(document.body).toHaveFocus();
    await userEvent.unhover(trigger());
    await closed();
    expect(onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason])).toEqual([
      [true, "trigger-hover"],
      [false, "trigger-hover"],
    ]);
  });

  it("waits for the pointer to rest", async () => {
    render(<Demo openDelay={80} />);
    await userEvent.hover(trigger());
    expect(screen.queryByRole("dialog")).toBeNull();
    await screen.findByRole("dialog");
  });

  it.each(["{Enter}", " "])(
    "%j opens it and moves the focus in, Escape gives it back",
    async (key) => {
      render(<Demo />);
      await userEvent.tab();
      await userEvent.keyboard(key);
      await waitFor(() => expect(screen.getByRole("button", { name: "Follow" })).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await closed();
      await waitFor(() => expect(trigger()).toHaveFocus());
    },
  );

  it("stays closed when Tab passes over it", async () => {
    render(<Demo />);
    await userEvent.tab();
    expect(trigger()).toHaveFocus();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("a press keeps a hovered card and moves into it, however long it has been open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onOpenChange = vi.fn();
    render(<Demo onOpenChange={onOpenChange} />);
    await user.hover(trigger());
    await screen.findByRole("dialog");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    await user.click(trigger());
    await waitFor(() => expect(screen.getByRole("button", { name: "Follow" })).toHaveFocus());
    await user.hover(document.body);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // Nothing opened or closed after the pointer had opened it.
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    await user.click(trigger());
    await closed();
  });

  it("gives the focus back when a hovered card that holds it goes", async () => {
    render(<Demo />);
    await userEvent.hover(trigger());
    const follow = await screen.findByRole("button", { name: "Follow" });
    await userEvent.click(follow);
    expect(follow).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it("goes when the page scrolls under a hovered card, not when the card scrolls or is kept", async () => {
    render(<Demo />);
    await userEvent.hover(trigger());
    fireEvent.scroll(await screen.findByRole("dialog"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.scroll(document);
    await closed();
    await userEvent.unhover(trigger());
    await userEvent.click(trigger());
    await screen.findByRole("dialog");
    fireEvent.scroll(document);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("can be controlled, and onOpenChange can cancel", async () => {
    const { rerender } = render(<Demo open={false} />);
    await userEvent.click(trigger());
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Demo open />);
    await screen.findByRole("dialog");
    rerender(<Demo open={false} />);
    await closed();
    rerender(<Demo key="new" onOpenChange={(_, details) => details.cancel()} />);
    await userEvent.click(trigger());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("moves the focus in when the app opens a card that was hovered before", async () => {
    const { rerender } = render(<Demo open={false} />);
    await userEvent.hover(trigger());
    rerender(<Demo open />);
    await screen.findByRole("dialog");
    await userEvent.unhover(trigger());
    rerender(<Demo open={false} />);
    await closed();
    rerender(<Demo open />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Follow" })).toHaveFocus());
    fireEvent.scroll(document);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("doesn't open from a disabled trigger", async () => {
    const load = vi.fn(async () => mara);
    render(
      <HoverCard openDelay={0} load={load}>
        <HoverCardTrigger disabled>@mara</HoverCardTrigger>
        <HoverCardContent>Never</HoverCardContent>
      </HoverCard>,
    );
    fireEvent.pointerEnter(trigger());
    await userEvent.click(trigger());
    await new Promise((resolve) => setTimeout(resolve, 130));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it("runs the caller's handlers, merges className last and forwards refs", async () => {
    const onClick = vi.fn();
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    render(
      <HoverCard>
        <HoverCardTrigger ref={triggerRef} onClick={onClick} className="font-normal">
          @mara
        </HoverCardTrigger>
        <HoverCardContent ref={contentRef} className="w-96" side="top">
          <HoverCardHeader name="Mara" />
        </HoverCardContent>
      </HoverCard>,
    );
    await userEvent.click(trigger());
    const card = await screen.findByRole("dialog");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(triggerRef.current).toHaveClass("font-normal");
    expect(triggerRef.current).not.toHaveClass("font-medium");
    expect(contentRef.current).toBe(card);
    expect(card).toHaveClass("w-96");
    expect(card).not.toHaveClass("w-80");
    expect(card.parentElement).toHaveAttribute("data-side", "top");
  });

  it("leaves the look to what it renders", () => {
    render(
      <HoverCard>
        <HoverCardTrigger render={<Button variant="outline" />}>Mara</HoverCardTrigger>
      </HoverCard>,
    );
    expect(trigger("Mara")).toHaveClass("no-underline");
    expect(trigger("Mara")).not.toHaveClass("rounded-xs");
  });

  it("leaves out facts without a value, and says which part stands alone", () => {
    const { container } = render(
      <HoverCardFacts
        items={[
          { label: "Team", value: "Growth" },
          { label: "Phone", value: null },
          { label: "Office", value: false },
          { label: "Open issues", value: 0 },
        ]}
      />,
    );
    expect(Array.from(container.querySelectorAll("dt"), (term) => term.textContent)).toEqual([
      "Team",
      "Open issues",
    ]);
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<HoverCardTrigger>@mara</HoverCardTrigger>)).toThrow(
      "HoverCardTrigger must be inside HoverCard.",
    );
    vi.restoreAllMocks();
  });

  it("has no accessibility violations, and renders on a server", async () => {
    vi.spyOn(console, "error");
    expect(renderToString(<Demo defaultOpen />)).toContain("@mara");
    expect(console.error).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    render(<Demo defaultOpen />);
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });
});

describe("HoverCard with load", () => {
  it("shows it is loading, then what came, and says so to who has moved in", async () => {
    const answer = later<Person>();
    render(<Loading load={() => answer.promise} />);
    await userEvent.click(trigger());
    const card = await screen.findByRole("dialog", { name: "Loading details" });
    expect(card).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(card).toHaveFocus());
    await act(async () => answer.resolve(mara));
    expect(card).toHaveAccessibleName("Mara Lindqvist");
    expect(card).not.toHaveAttribute("aria-busy");
    expect(within(card).getByRole("status")).toHaveTextContent("Mara Lindqvist");
  });

  it("says nothing about a card that is only hovered", async () => {
    const answer = later<Person>();
    render(<Loading load={() => answer.promise} />);
    await userEvent.hover(trigger());
    const card = await screen.findByRole("dialog");
    await act(async () => answer.resolve(mara));
    expect(card).toHaveAccessibleName("Mara Lindqvist");
    expect(within(card).getByRole("status")).toBeEmptyDOMElement();
  });

  it("doesn't say a second time what a press on a loaded card reads out by itself", async () => {
    const answer = later<Person>();
    render(<Loading load={() => answer.promise} />);
    await userEvent.hover(trigger());
    const card = await screen.findByRole("dialog");
    await act(async () => answer.resolve(mara));
    await userEvent.click(trigger());
    await waitFor(() => expect(card).toHaveFocus());
    expect(within(card).getByRole("status")).toBeEmptyDOMElement();
  });

  it("loads when `load` comes while the card is open", async () => {
    const { rerender } = render(<Loading defaultOpen content={{ children: "No one yet" }} />);
    await screen.findByText("No one yet");
    rerender(<Loading defaultOpen load={async () => mara} />);
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAccessibleName("Mara Lindqvist"));
  });

  it("loads before the card opens, and once for two hovers", async () => {
    const load = vi.fn(async () => mara);
    render(<Loading load={load} openDelay={250} />);
    await userEvent.hover(trigger());
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1), { interval: 10 });
    expect(screen.queryByRole("dialog")).toBeNull();
    // Never a skeleton: it was there in time.
    expect(await screen.findByRole("dialog")).toHaveAccessibleName("Mara Lindqvist");
    await userEvent.unhover(trigger());
    await closed();
    await userEvent.hover(trigger());
    await screen.findByRole("dialog");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("doesn't load when the pointer or Tab only passes, and does when the focus stays", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const load = vi.fn(async () => mara);
    render(<Loading load={load} openDelay={400} />);
    await user.hover(trigger());
    await user.unhover(trigger());
    await user.tab();
    await user.tab();
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(load).not.toHaveBeenCalled();
    await user.tab();
    await act(() => vi.advanceTimersByTimeAsync(110));
    expect(load).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens nothing when the answer comes after the pointer has left", async () => {
    const answer = later<Person>();
    render(<Loading load={() => answer.promise} />);
    await userEvent.hover(trigger());
    await screen.findByRole("dialog");
    await userEvent.unhover(trigger());
    await closed();
    await act(async () => answer.resolve(mara));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shares what a key has loaded, for 5 minutes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const load = vi.fn(async () => mara);
    render(<Loading load={load} cacheKey="shared" />);
    await user.click(trigger());
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAccessibleName("Mara Lindqvist"));
    await user.keyboard("{Escape}");
    await closed();
    const second = render(<Loading load={load} cacheKey="shared" />);
    const [, other] = screen.getAllByRole("button");
    await user.click(other as HTMLElement);
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Mara Lindqvist");
    expect(load).toHaveBeenCalledTimes(1);
    second.unmount();
    await act(() => vi.advanceTimersByTimeAsync(5 * 60_000));
    await user.click(trigger());
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("loads another key's card anew", async () => {
    const load = vi.fn(async () => mara);
    const { rerender } = render(<Loading load={load} cacheKey="row 1" defaultOpen />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    rerender(<Loading load={load} cacheKey="row 2" defaultOpen />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it("offers to try again when it failed, and keeps the focus in the card", async () => {
    const load = vi.fn(async () => mara);
    load.mockRejectedValueOnce(new Error("offline"));
    render(<Loading load={load} />);
    await userEvent.click(trigger());
    const card = await screen.findByRole("dialog", { name: "The details couldn’t be loaded" });
    await userEvent.click(within(card).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(card).toHaveAccessibleName("Mara Lindqvist"));
    expect(load).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(card.contains(document.activeElement)).toBe(true));
  });

  it("hands the error and a retry to your own message, also when load throws at once", async () => {
    let calls = 0;
    const load = () => {
      calls += 1;
      if (calls === 1) throw new Error("no network");
      return Promise.resolve(mara);
    };
    render(
      <Loading
        load={load}
        content={{
          error: ({ error, retry }) => (
            <button type="button" onClick={retry}>
              {(error as Error).message}
            </button>
          ),
        }}
      />,
    );
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole("button", { name: "no network" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAccessibleName("Mara Lindqvist"));
  });

  it("tries again by itself on the next visit", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const load = vi.fn(async () => mara);
    load.mockRejectedValueOnce(new Error("offline"));
    render(<Loading load={load} />);
    await user.click(trigger());
    await screen.findByRole("button", { name: "Try again" });
    await user.keyboard("{Escape}");
    await closed();
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(load).toHaveBeenCalledTimes(1);
    await user.click(trigger());
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAccessibleName("Mara Lindqvist"));
  });

  it("loads once in StrictMode, and takes its own words", async () => {
    const answer = later<Person>();
    const load = vi.fn(() => answer.promise);
    render(
      <StrictMode>
        <Loading
          load={load}
          content={{ loading: <p>One moment</p>, loadingLabel: "Laddar", errorLabel: "Nej" }}
        />
      </StrictMode>,
    );
    await userEvent.click(trigger());
    const card = await screen.findByRole("dialog", { name: "Laddar" });
    expect(card).toHaveTextContent("One moment");
    await act(async () => answer.reject(new Error("no")));
    expect(card).toHaveAccessibleName("Nej");
    expect(load).toHaveBeenCalledTimes(1);
  });
});

function Row({ start = false }) {
  const [open, setOpen] = useState(start);
  return (
    <HoverCardGroup>
      <HoverCard openDelay={150} closeDelay={5000} open={open} onOpenChange={setOpen}>
        <HoverCardTrigger>Ada</HoverCardTrigger>
        <HoverCardContent>
          <HoverCardHeader name="About Ada" />
          <button type="button" onClick={() => setOpen(false)}>
            Follow
          </button>
        </HoverCardContent>
      </HoverCard>
      <HoverCard openDelay={150} closeDelay={5000}>
        <HoverCardTrigger>Ben</HoverCardTrigger>
        <HoverCardContent>
          <HoverCardHeader name="About Ben" />
        </HoverCardContent>
      </HoverCard>
    </HoverCardGroup>
  );
}

describe("HoverCardGroup", () => {
  it("opens the next card at once and closes the one before", async () => {
    render(<Row />);
    await userEvent.hover(trigger("Ada"));
    expect(screen.queryByRole("dialog")).toBeNull();
    await screen.findByRole("dialog", { name: "About Ada" });
    await userEvent.hover(trigger("Ben"));
    expect(screen.getByRole("dialog", { name: "About Ben" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
  });

  it("doesn't replace a card somebody has moved into, until it is closed", async () => {
    render(<Row />);
    await userEvent.click(trigger("Ada"));
    const follow = await screen.findByRole("button", { name: "Follow" });
    await waitFor(() => expect(follow).toHaveFocus());
    await userEvent.hover(trigger("Ben"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("About Ada");
    await userEvent.unhover(trigger("Ben"));
    // Also when the app closes it, which onOpenChange never hears of.
    await userEvent.click(follow);
    await closed();
    await userEvent.hover(trigger("Ben"));
    expect(await screen.findByRole("dialog")).toHaveAccessibleName("About Ben");
  });

  it("leaves no timer behind when it goes with an open card", () => {
    vi.useFakeTimers();
    const group = (
      <HoverCardGroup>
        <Demo defaultOpen />
      </HoverCardGroup>
    );
    for (const element of [group, <StrictMode key="strict">{group}</StrictMode>]) {
      const { unmount } = render(element);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      vi.runOnlyPendingTimers();
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    }
  });

  it("knows a card the app has opened", async () => {
    render(<Row start />);
    await screen.findByRole("dialog", { name: "About Ada" });
    await userEvent.hover(trigger("Ben"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("About Ada");
  });

  it("closes the open card when the app opens another", async () => {
    const pair = (second: boolean) => (
      <HoverCardGroup>
        <Demo defaultOpen />
        <HoverCard open={second}>
          <HoverCardTrigger>Ben</HoverCardTrigger>
          <HoverCardContent aria-label="About Ben">Ben</HoverCardContent>
        </HoverCard>
      </HoverCardGroup>
    );
    const { rerender } = render(pair(false));
    await screen.findByRole("dialog", { name: "Mara Lindqvist" });
    rerender(pair(true));
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("About Ben");
  });
});
