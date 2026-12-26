import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Feed, FeedItem, FeedNew, type FeedProps } from "./feed.js";

interface Post {
  id: string;
}
const posts = (...ids: (string | number)[]): Post[] => ids.map((id) => ({ id: `${id}` }));

const draw = ({ id }: Post) => (
  <FeedItem labelledBy={`title-${id}`}>
    <h2 id={`title-${id}`}>Post {id}</h2>
    <button type="button">Like {id}</button>
    <input aria-label={`Answer ${id}`} />
  </FeedItem>
);
const News = (props: Partial<FeedProps<Post>>) => (
  <Feed label="News" items={posts(1, 2, 3)} getKey={({ id }) => id} {...props}>
    {props.children ?? draw}
  </Feed>
);

/** Two posts, and two that wait on the pill. */
function PageWithNew() {
  const [items, setItems] = useState(posts(1, 2));
  const [waiting, setWaiting] = useState(posts(4, 3));
  return (
    <News
      items={items}
      newCount={waiting.length}
      onShowNew={() => {
        setItems([...waiting, ...items]);
        setWaiting([]);
      }}
    />
  );
}

/** One post, and one that is fetched when the pill is pressed. */
function PageThatFetches({ fetchNew }: { fetchNew: () => Promise<void> }) {
  const [items, setItems] = useState(posts(1));
  return (
    <News
      items={items}
      newCount={items.length === 1 ? 1 : 0}
      onShowNew={async () => {
        await fetchNew();
        setItems(posts(2, 1));
      }}
    />
  );
}

/** jsdom has no scrollIntoView. */
function watchScrollIntoView() {
  const seen = vi.fn();
  Element.prototype.scrollIntoView = seen;
  return seen;
}

const feed = () => screen.getByRole("feed");
const post = (id: string | number) => screen.getByRole("article", { name: `Post ${id}` });
const shown = () =>
  within(feed())
    .getAllByRole("article")
    .map((item) => item.querySelector("h2")?.textContent);
const button = (name: string) => screen.getByRole("button", { name });

describe("Feed", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("is a named feed whose articles say their place, and is accessible", async () => {
    render(<News />);
    expect(feed()).toHaveAccessibleName("News");
    expect(post(2)).toHaveAttribute("aria-posinset", "2");
    expect(post(2)).toHaveAttribute("aria-setsize", "3");
    expect(post(2)).toHaveAttribute("tabindex", "0");
    await expectNoA11yViolations(document.body);
  });

  it("says that nobody knows how many there are, or the number it is told", () => {
    const { rerender } = render(<News hasMore onLoadMore={async () => {}} />);
    expect(post(1)).toHaveAttribute("aria-setsize", "-1");
    rerender(<News hasMore total={40} onLoadMore={async () => {}} />);
    expect(post(1)).toHaveAttribute("aria-setsize", "40");
    rerender(<News hasNewer onLoadNewer={async () => {}} />);
    expect(post(1)).toHaveAttribute("aria-setsize", "-1");
  });

  it("goes from article to article with Page Down and Page Up, also from a button in one", () => {
    render(<News />);
    act(() => post(1).focus());
    expect(fireEvent.keyDown(post(1), { key: "PageDown" })).toBe(false);
    expect(post(2)).toHaveFocus();
    act(() => button("Like 2").focus());
    fireEvent.keyDown(button("Like 2"), { key: "PageDown" });
    expect(post(3)).toHaveFocus();
    fireEvent.keyDown(post(3), { key: "PageUp" });
    expect(post(2)).toHaveFocus();
  });

  it("leaves Page Down to the page at the end, and to a field in an article", () => {
    render(<News />);
    act(() => post(3).focus());
    expect(fireEvent.keyDown(post(3), { key: "PageDown" })).toBe(true);
    const field = screen.getByRole("textbox", { name: "Answer 1" });
    act(() => field.focus());
    expect(fireEvent.keyDown(field, { key: "PageDown" })).toBe(true);
    expect(field).toHaveFocus();
    expect(fireEvent.keyDown(post(1), { key: "PageDown", shiftKey: true })).toBe(true);
  });

  it("goes past the feed with Ctrl and End, and before it with Ctrl and Home", () => {
    const page = (newCount: number) => (
      <>
        <button type="button">Before</button>
        <News newCount={newCount} onShowNew={() => {}} hasMore onLoadMore={async () => {}} />
        <button type="button">After</button>
      </>
    );
    const { rerender } = render(page(0));
    act(() => post(2).focus());
    fireEvent.keyDown(post(2), { key: "End", ctrlKey: true });
    expect(button("After")).toHaveFocus();
    act(() => post(2).focus());
    fireEvent.keyDown(post(2), { key: "Home", ctrlKey: true });
    expect(button("Before")).toHaveFocus();
    rerender(page(4));
    act(() => post(2).focus());
    fireEvent.keyDown(post(2), { key: "Home", ctrlKey: true });
    expect(button("4 new")).toHaveFocus();
  });

  it("takes the keys of a feed inside an article only once", () => {
    render(
      <News items={posts(1, 2)}>
        {({ id }) => (
          <FeedItem labelledBy={`title-${id}`}>
            <h2 id={`title-${id}`}>Post {id}</h2>
            <Feed label={`Answers ${id}`} items={["a", "b"]} getKey={(one) => one}>
              {(one) => <FeedItem aria-label={`Answer ${id}${one}`} />}
            </Feed>
          </FeedItem>
        )}
      </News>,
    );
    const answer = (name: string) => screen.getByRole("article", { name: `Answer ${name}` });
    act(() => answer("1a").focus());
    fireEvent.keyDown(answer("1a"), { key: "PageDown" });
    expect(answer("1b")).toHaveFocus();
    // The inner one has no more, so the outer one goes on.
    fireEvent.keyDown(answer("1b"), { key: "PageDown" });
    expect(post(2)).toHaveFocus();
  });

  it("draws an item that comes twice only once, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<News items={posts(1, 2, 1, 3, 2)} />);
    expect(shown()).toEqual(["Post 1", "Post 2", "Post 3"]);
    expect(post(3)).toHaveAttribute("aria-posinset", "3");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"1"');
  });

  it("offers what is new, and takes the focus to it once it was asked for", async () => {
    const user = userEvent.setup();
    render(<PageWithNew />);
    expect(shown()).toEqual(["Post 1", "Post 2"]);
    await user.click(button("2 new"));
    expect(shown()).toEqual(["Post 4", "Post 3", "Post 1", "Post 2"]);
    expect(post(4)).toHaveFocus();
    expect(screen.queryByRole("button", { name: /new/ })).toBeNull();
  });

  it("waits for new ones that are fetched only then, and keeps the pill when that fails", async () => {
    const user = userEvent.setup();
    let answer = (_ok: boolean) => {};
    const fetchNew = () =>
      new Promise<void>((yes, no) => {
        answer = (ok) => (ok ? yes() : no(new Error("no")));
      });
    render(<PageThatFetches fetchNew={fetchNew} />);
    await user.click(button("1 new"));
    expect(button("1 new")).toHaveAttribute("aria-busy", "true");
    await act(async () => answer(false));
    expect(button("1 new")).not.toHaveAttribute("aria-busy", "true");
    await user.click(button("1 new"));
    await act(async () => answer(true));
    await waitFor(() => expect(post(2)).toHaveFocus());
  });

  it("leaves the focus alone when items come in before the others by themselves", () => {
    const { rerender } = render(<News />);
    act(() => post(2).focus());
    rerender(<News items={posts(5, 4, 1, 2, 3)} />);
    expect(post(2)).toHaveFocus();
  });

  it("shows them by itself at the beginning, but not while the focus is in the feed", () => {
    const onShowNew = vi.fn();
    const { rerender } = render(<News fresh="show" onShowNew={onShowNew} />);
    rerender(<News fresh="show" onShowNew={onShowNew} newCount={1} />);
    expect(onShowNew).toHaveBeenCalledTimes(1);
    act(() => post(1).focus());
    rerender(<News fresh="show" onShowNew={onShowNew} newCount={2} />);
    expect(onShowNew).toHaveBeenCalledTimes(1);
    expect(button("2 new")).toBeInTheDocument();
  });

  it("offers them on the pill to those who have scrolled on", () => {
    const onShowNew = vi.fn();
    const { rerender } = render(<News fresh="show" onShowNew={onShowNew} />);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -300));
    rerender(<News fresh="show" onShowNew={onShowNew} newCount={1} />);
    expect(onShowNew).not.toHaveBeenCalled();
  });

  it("says a new count at most once a minute, and then the last one", () => {
    vi.useFakeTimers();
    const onShowNew = () => {};
    const heard = () => screen.getAllByRole("status")[0]?.textContent;
    const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    const { rerender } = render(<News onShowNew={onShowNew} newCount={1} />);
    pass(1000);
    expect(heard()).toBe("1 new");
    pass(9000);
    rerender(<News onShowNew={onShowNew} newCount={2} />);
    pass(9000);
    rerender(<News onShowNew={onShowNew} newCount={5} />);
    pass(9000);
    expect(heard()).toBe("");
    pass(33_000);
    expect(heard()).toBe("5 new");
  });

  it("hands the focus on when its article is taken out, and to the words when none is left", () => {
    const { rerender } = render(<News />);
    act(() => button("Like 2").focus());
    rerender(<News items={posts(1, 3)} />);
    expect(post(3)).toHaveFocus();
    rerender(<News items={posts(1)} />);
    expect(post(1)).toHaveFocus();
    rerender(<News items={[]} />);
    expect(screen.getByText("Nothing here yet")).toHaveFocus();
  });

  it("begins at the item that people come back to, unless something has the focus", () => {
    const seen = watchScrollIntoView();
    const { unmount } = render(<News initialKey="3" />);
    expect(post(3)).toHaveFocus();
    expect(seen.mock.contexts[0]).toBe(post(3));
    unmount();
    // biome-ignore lint/a11y/noAutofocus: something else has the focus.
    render(<input autoFocus aria-label="Search" />);
    render(<News initialKey="3" />);
    expect(screen.getByRole("textbox", { name: "Search" })).toHaveFocus();
  });

  it("begins there also when the items come later", () => {
    const { rerender } = render(<News initialKey="2" items={[]} loading />);
    rerender(<News initialKey="2" />);
    expect(post(2)).toHaveFocus();
    // Another filter, and back again: nobody comes from anywhere now.
    act(() => post(2).blur());
    rerender(<News initialKey="2" items={[]} loading />);
    rerender(<News initialKey="2" />);
    expect(document.body).toHaveFocus();
  });

  it("draws stand-ins while more is on its way, and none after an error", async () => {
    const user = userEvent.setup();
    let fail = () => {};
    const onLoadMore = () =>
      new Promise<void>((_, no) => {
        fail = () => no(new Error("no"));
      });
    render(<News hasMore auto={false} onLoadMore={onLoadMore} />);
    const waiting = () => document.querySelectorAll("[data-slot=feed-skeleton]");
    expect(waiting()).toHaveLength(0);
    await user.click(button("Load more"));
    expect(waiting()).toHaveLength(3);
    // Some screen readers leave out what is busy, and people go on reading here.
    expect(feed()).not.toHaveAttribute("aria-busy", "true");
    await act(async () => fail());
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't load.");
    expect(waiting()).toHaveLength(0);
  });

  it("shows stand-ins before the first items, and words once there are none", () => {
    const words = () => screen.queryByText("Nothing here yet");
    const { rerender } = render(<News items={[]} loading skeleton={<i data-testid="one" />} />);
    expect(screen.getAllByTestId("one")).toHaveLength(3);
    expect(words()).toBeNull();
    rerender(
      <News hasMore loading onLoadMore={async () => {}} skeleton={<i data-testid="one" />} />,
    );
    expect(screen.getAllByTestId("one")).toHaveLength(3);
    // The first page is one of those that it loads by itself.
    rerender(<News items={[]} hasMore onLoadMore={async () => {}} skeleton={null} />);
    expect(words()).toBeNull();
    rerender(<News items={[]} />);
    expect(words()).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<News items={[]} empty={<p>Write the first one.</p>} />);
    expect(screen.getByText("Write the first one.")).toBeInTheDocument();
    expect(words()).toBeNull();
  });

  it("keeps what an item has in it when others arrive", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<News />);
    await user.type(screen.getByRole("textbox", { name: "Answer 2" }), "Hello");
    rerender(<News items={posts(9, 1, 2, 3)} />);
    expect(screen.getByRole("textbox", { name: "Answer 2" })).toHaveValue("Hello");
  });

  it("takes words of another language, a ref and attributes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Feed
        ref={ref}
        label="Neues"
        items={posts(1)}
        getKey={({ id }) => id}
        newCount={2}
        onShowNew={() => {}}
        onLoadMore={async () => {}}
        labels={{ new: (count) => `${count} neue`, end: "Das ist alles" }}
        className="max-w-lg"
        data-testid="root"
      >
        {draw}
      </Feed>,
    );
    expect(button("2 neue")).toBeInTheDocument();
    expect(screen.getByText("Das ist alles")).toBeInTheDocument();
    expect(ref.current).toBe(screen.getByTestId("root"));
    expect(ref.current).toHaveClass("max-w-lg");
  });

  it("draws the items on a server", () => {
    const html = renderToString(<News newCount={3} onShowNew={() => {}} />).replaceAll(
      "<!-- -->",
      "",
    );
    expect(html).toContain("Post 2");
    expect(html).toContain('aria-posinset="2"');
  });
});

describe("FeedNew", () => {
  it("is a button for a chat of one's own, and nothing without a count", async () => {
    const onClick = vi.fn();
    const { rerender } = render(<FeedNew count={2} direction="down" onClick={onClick} />);
    await userEvent.click(button("2 new"));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<FeedNew count={0} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
