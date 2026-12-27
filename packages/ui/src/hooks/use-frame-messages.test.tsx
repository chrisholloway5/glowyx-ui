import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type UseFrameMessagesOptions, useFrameMessages } from "./use-frame-messages.js";

const pay = "https://pay.example.com";
let send: (message: unknown) => boolean = () => false;

function Page({
  id = "frame",
  first,
  ...options
}: UseFrameMessagesOptions & { id?: string; first?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const post = useFrameMessages({ ...options, frame });
  useEffect(() => {
    send = post;
    if (first) post(first);
  }, [post, first]);
  return <iframe key={id} ref={frame} title="Payment" />;
}

interface SaidProps {
  said: (isSent: boolean) => void;
}

function Child({ post, said }: SaidProps & { post: (message: string) => boolean }) {
  useEffect(() => said(post("from a child")), [post, said]);
  return null;
}

function Around({ said }: SaidProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const post = useFrameMessages<string>({ frame, origin: pay, onMessage: () => {} });
  return (
    <>
      <iframe ref={frame} title="Payment" />
      <Child post={post} said={said} />
    </>
  );
}

function Inside({ origin = pay, onMessage = () => {} }: Partial<UseFrameMessagesOptions>) {
  send = useFrameMessages({ origin, onMessage });
  return null;
}

function frame() {
  const element = screen.getByTitle<HTMLIFrameElement>("Payment");
  const inside = element.contentWindow as Window;
  return { element, inside, post: vi.spyOn(inside, "postMessage").mockImplementation(() => {}) };
}

/** What the browser does when a page posts to this one. */
const say = (source: Window | null, data: unknown, origin = pay) =>
  act(() => void window.dispatchEvent(new MessageEvent("message", { data, origin, source })));

afterEach(() => vi.restoreAllMocks());

describe("useFrameMessages", () => {
  it("hears the page in the frame, and no other window or origin", () => {
    const onMessage = vi.fn();
    render(<Page origin={pay} onMessage={onMessage} />);
    const { inside } = frame();
    say(inside, "mine");
    say(window, "another window");
    say(null, "nobody");
    say(inside, "another origin", "https://pay.example.com.evil.example");
    expect(onMessage.mock.calls.map(([data]) => data)).toEqual(["mine"]);
  });

  it.each(["*", "", "localhost:3000", "pay.example.com"])("throws for the origin %j", (origin) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Page origin={origin} onMessage={() => {}} />)).toThrow(
      'needs the origin of the other page, such as "https://pay.example.com"',
    );
  });

  it("takes the origin out of a longer address", () => {
    const onMessage = vi.fn();
    render(<Page origin={`${pay}/checkout?id=1`} onMessage={onMessage} />);
    say(frame().inside, "mine");
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  it("leaves out what accepts turns down", () => {
    const onMessage = vi.fn();
    const accepts = (data: unknown): data is string => typeof data === "string";
    render(<Page origin={pay} onMessage={onMessage} accepts={accepts} />);
    const { inside } = frame();
    say(inside, 5);
    say(inside, "five");
    expect(onMessage.mock.calls.map(([data]) => data)).toEqual(["five"]);
  });

  it("keeps what is sent until the frame has loaded, in order", () => {
    render(<Page origin={pay} onMessage={() => {}} first="one" />);
    const { element, post } = frame();
    expect(send("two")).toBe(true);
    expect(post).not.toHaveBeenCalled();
    fireEvent.load(element);
    send("three");
    expect(post.mock.calls).toEqual([
      ["one", pay],
      ["two", pay],
      ["three", pay],
    ]);
  });

  it("keeps what a child sends in an effect of its own, which runs first", () => {
    const said = vi.fn();
    render(<Around said={said} />);
    const { element, post } = frame();
    fireEvent.load(element);
    expect(said.mock.calls).toEqual([[true]]);
    expect(post.mock.calls).toEqual([["from a child", pay]]);
  });

  it("keeps a copy, and says at once what can't be copied", () => {
    render(<Page origin={pay} onMessage={() => {}} />);
    const { element, post } = frame();
    const message = { amount: 5 };
    send(message);
    message.amount = 500;
    expect(() => send(() => {})).toThrow("could not be cloned");
    fireEvent.load(element);
    expect(post.mock.calls).toEqual([[{ amount: 5 }, pay]]);
  });

  it("goes on waiting for a frame that loads late, when the page around it has loaded", () => {
    render(<Page origin={pay} onMessage={() => {}} first="one" />);
    const { element, post } = frame();
    // As with loading="lazy": the frame still holds the empty page that each one begins with.
    act(() => void window.dispatchEvent(new Event("load")));
    expect(post).not.toHaveBeenCalled();
    fireEvent.load(element);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("sends once the frame has spoken, though it still loads", () => {
    render(<Page origin={pay} onMessage={() => send("answer")} first="one" />);
    const { inside, post } = frame();
    say(inside, "hello");
    expect(post.mock.calls.map(([message]) => message)).toEqual(["one", "answer"]);
  });

  it("knows a frame that had loaded before it could listen, as on a server's page", () => {
    // Nobody can look into a page of others: not at its document, nor at the prototype of its window.
    const postMessage = vi.fn();
    const inside: Window = Object.assign(Object.create(null), { postMessage });
    vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockReturnValue(inside);
    render(<Page origin={pay} onMessage={() => {}} />);
    const { post } = frame();
    send("one");
    expect(post).toHaveBeenCalledWith("one", pay);
  });

  it("keeps the last fifty", () => {
    render(<Page origin={pay} onMessage={() => {}} />);
    const { element, post } = frame();
    for (let count = 0; count < 52; count++) send(count);
    fireEvent.load(element);
    expect(post).toHaveBeenCalledTimes(50);
    expect(post.mock.calls[0]?.[0]).toBe(2);
  });

  it("gives nothing that was meant for one page to another", () => {
    const { rerender } = render(<Page origin={pay} onMessage={() => {}} first="secret" />);
    rerender(<Page origin="https://shop.example.com" onMessage={() => {}} first="secret" />);
    const { element, post } = frame();
    fireEvent.load(element);
    expect(post).not.toHaveBeenCalled();
    send("hello");
    expect(post.mock.calls).toEqual([["hello", "https://shop.example.com"]]);
  });

  it("follows a frame that is replaced, and waits for that one to load", () => {
    const onMessage = vi.fn();
    const { rerender } = render(<Page origin={pay} onMessage={onMessage} />);
    const old = frame();
    fireEvent.load(old.element);
    rerender(<Page id="new" origin={pay} onMessage={onMessage} />);
    const { element, inside, post } = frame();
    say(old.inside, "old");
    send("hello");
    expect(post).not.toHaveBeenCalled();
    fireEvent.load(element);
    expect(post).toHaveBeenCalledTimes(1);
    say(inside, "new");
    expect(onMessage.mock.calls.map(([data]) => data)).toEqual(["new"]);
  });

  it("says that a frame without an origin can only be heard", () => {
    const onMessage = vi.fn();
    render(<Page origin="null" onMessage={onMessage} />);
    say(frame().inside, "height", "null");
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(() => send("hello")).toThrow("can only be heard");
  });

  it("talks with the page around it, and with nobody on a page that stands alone", () => {
    const onMessage = vi.fn();
    render(<Inside onMessage={onMessage} />);
    expect(send("hello")).toBe(false);
    const parent = { postMessage: vi.fn() } as unknown as Window;
    vi.spyOn(window, "parent", "get").mockReturnValue(parent);
    expect(send("hello")).toBe(true);
    expect(parent.postMessage).toHaveBeenCalledWith("hello", pay);
  });

  it("calls the newest function, listens once, and gives the same send", () => {
    const add = vi.spyOn(window, "addEventListener");
    const onMessage = vi.fn();
    const { rerender } = render(<Page origin={pay} onMessage={() => {}} />);
    const before = send;
    rerender(<Page origin={pay} onMessage={onMessage} />);
    say(frame().inside, "mine");
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(add.mock.calls.filter(([type]) => type === "message")).toHaveLength(1);
    expect(send).toBe(before);
  });

  it("hears and sends nothing after it has gone, also in StrictMode", () => {
    const onMessage = vi.fn();
    const { unmount } = render(<Page origin={pay} onMessage={onMessage} />, {
      wrapper: StrictMode,
    });
    const { inside, post } = frame();
    say(inside, "one");
    expect(onMessage).toHaveBeenCalledTimes(1);
    unmount();
    say(inside, "two");
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(send("late")).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it("draws on a server", () => {
    expect(renderToString(<Page origin={pay} onMessage={() => {}} />)).toContain("Payment");
    expect(renderHook(() => useFrameMessages({ origin: pay, onMessage: () => {} }))).toBeTruthy();
  });
});
