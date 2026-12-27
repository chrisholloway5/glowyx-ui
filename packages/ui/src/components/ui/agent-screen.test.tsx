import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AgentScreen,
  type AgentScreenAction,
  AgentScreenBar,
  type AgentScreenInput,
  AgentScreenLog,
  type AgentScreenProps,
  AgentScreenView,
} from "./agent-screen.js";

/** The pictures the browser was asked to decode, by address. */
let asked: Map<string, { ready: () => void; fail: () => void }>;

beforeEach(() => {
  asked = new Map();
  // jsdom knows of no pointers that are down.
  HTMLElement.prototype.setPointerCapture = () => {};
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decode() {
        return new Promise<void>((resolve, reject) => {
          asked.set(this.src, { ready: resolve, fail: () => reject(new Error("broken")) });
        });
      }
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const arrive = (src: string) => act(async () => asked.get(src)?.ready());
const break_ = (src: string) => act(async () => asked.get(src)?.fail());
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=agent-screen${name}]`);
const drawn = () => [...document.querySelectorAll("img")].map((image) => image.getAttribute("src"));
const live = () => screen.queryByRole("img", { name: "A booking form" });
const field = () => screen.getByRole("textbox", { name: "Remote screen" });
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;

const actions: AgentScreenAction[] = [
  { id: "a", label: "Opened the booking page", src: "/a.png", time: "2026-05-04T09:12:05Z" },
  { id: "b", label: "Read the opening hours", time: "2026-05-04T09:12:31Z" },
  { id: "c", label: "Chose a table for four", src: "/c.png" },
];

/** 1000 by 500 pixels, drawn 500 px wide at 100, 50. */
function place(element: HTMLElement) {
  element.getBoundingClientRect = () =>
    ({ left: 100, top: 50, width: 500, height: 250, right: 600, bottom: 300 }) as DOMRect;
}

/** An app whose service hands control over at once. */
function App({ sent, ...props }: AgentScreenProps & { sent?: AgentScreenInput[] }) {
  const [control, setControl] = useState<"agent" | "person">("agent");
  return (
    <AgentScreen
      alt="A booking form"
      src="/1.png"
      width={1000}
      height={500}
      control={control}
      onControlChange={setControl}
      onInput={(input) => sent?.push(input)}
      {...props}
    />
  );
}

const short = (sent: AgentScreenInput[]) =>
  sent.map((input) =>
    "key" in input
      ? `${input.type} ${input.key}`
      : "text" in input
        ? `text ${input.text}`
        : `${input.type} ${input.x},${input.y}`,
  );

describe("AgentScreen", () => {
  it("has the screen's proportions and its picture in the server's HTML", () => {
    const html = renderToString(
      <AgentScreen src="/1.png" alt="A booking form" width={390} height={844} />,
    );
    expect(html).toContain("aspect-ratio:390 / 844");
    expect(html).toContain('src="/1.png"');
    expect(renderToString(<AgentScreen status="pending" />)).toContain("aspect-ratio:1280 / 800");
  });

  it("keeps the last picture until the next can be drawn", async () => {
    const { rerender } = render(<AgentScreen src="/1.png" alt="A booking form" />);
    rerender(<AgentScreen src="/2.png" alt="A booking form" />);
    expect(drawn()).toEqual(["/1.png"]);
    await arrive("/2.png");
    expect(live()).toHaveAttribute("src", "/2.png");
    // The one before stays below, so that no frame is empty.
    expect(drawn()).toEqual(["/1.png", "/2.png"]);
    rerender(<AgentScreen src="/3.png" alt="A booking form" />);
    await break_("/3.png");
    expect(live()).toHaveAttribute("src", "/2.png");
  });

  it("shows pictures that come faster than they can be drawn, and never goes back to an older one", async () => {
    const { rerender } = render(<AgentScreen src="/1.png" alt="A booking form" />);
    for (const src of ["/2.png", "/3.png", "/4.png"])
      rerender(<AgentScreen src={src} alt="A booking form" />);
    await arrive("/3.png");
    expect(live()).toHaveAttribute("src", "/3.png");
    await arrive("/2.png");
    expect(live()).toHaveAttribute("src", "/3.png");
    await arrive("/4.png");
    expect(live()).toHaveAttribute("src", "/4.png");
  });

  it("says that it waits for the first picture, and when there is none", async () => {
    const { rerender } = render(<AgentScreen />);
    expect(screen.getByText("Waiting for the first picture")).toBeInTheDocument();
    rerender(<AgentScreen status="error" />);
    expect(screen.getByText("There is no picture of this")).toBeInTheDocument();
    rerender(<AgentScreen src="/gone.png" alt="A booking form" />);
    await break_("/gone.png");
    expect(live()).toBeNull();
    expect(screen.getByText("There is no picture of this")).toBeInTheDocument();
  });

  it("says how old the picture is after five seconds, until a new one comes", async () => {
    vi.useFakeTimers({ now: 0 });
    const { rerender } = render(<AgentScreen src="/1.png" locale="en-US" />);
    await arrive("/1.png");
    act(() => vi.advanceTimersByTime(5000));
    expect(slot("-age")).toBeNull();
    act(() => vi.advanceTimersByTime(3000));
    expect(slot("-age")).toHaveTextContent("Picture from 8 seconds ago");
    rerender(<AgentScreen src="/2.png" locale="en-US" />);
    await arrive("/2.png");
    expect(slot("-age")).toBeNull();
    rerender(<AgentScreen src="/2.png" locale="en-US" takenAt={-120_000} />);
    expect(slot("-age")).toHaveTextContent("Picture from 2 minutes ago");
    rerender(<AgentScreen src="/2.png" locale="en-US" takenAt={null} />);
    expect(slot("-age")).toBeNull();
    // Nothing changes on a screen that is finished.
    rerender(<AgentScreen src="/2.png" status="done" takenAt={-120_000} />);
    expect(slot("-age")).toBeNull();
  });

  it("puts the pointer at its share of the screen, and marks each press once", () => {
    const at = (x: number, pressed: boolean) => (
      <AgentScreen src="/1.png" width={1000} height={500} pointer={{ x, y: 100, pressed }} />
    );
    const { rerender } = render(at(250, false));
    expect(slot("-pointer")).toHaveStyle({ transform: "translate(25%,20%)" });
    expect(slot("-press")).not.toHaveAttribute("data-played");
    rerender(at(500, true));
    expect(slot("-pointer")).toHaveStyle({ transform: "translate(50%,20%)" });
    const first = slot("-press");
    expect(first).toHaveAttribute("data-played");
    rerender(at(500, false));
    expect(slot("-press")).toBe(first);
    rerender(at(500, true));
    expect(slot("-press")).not.toBe(first);
    rerender(<AgentScreen src="/1.png" status="done" pointer={{ x: 1, y: 1 }} />);
    expect(slot("-pointer")).toBeNull();
  });

  it("asks for control, and lets nothing out before it has come", async () => {
    const user = userEvent.setup();
    const onControlChange = vi.fn();
    const onInput = vi.fn();
    const props = { src: "/1.png", onControlChange, onInput };
    const { rerender } = render(<AgentScreen {...props} />);
    const button = screen.getByRole("button", { name: "Take over" });
    await user.click(button);
    expect(onControlChange).toHaveBeenCalledExactlyOnceWith("person");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Asking the agent to let go")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(button);
    await user.keyboard("x");
    fireEvent.pointerDown(slot("-stage") as HTMLElement);
    expect(onControlChange).toHaveBeenCalledTimes(1);
    expect(onInput).not.toHaveBeenCalled();

    rerender(<AgentScreen {...props} control="person" />);
    expect(field()).toHaveFocus();
    expect(field()).toHaveAccessibleDescription("Ctrl+Alt+Escape leaves the screen");
    await user.keyboard("x");
    expect(onInput).toHaveBeenCalledTimes(2);

    // Handing back: nothing more goes out from the moment it was asked for.
    await user.click(screen.getByRole("button", { name: "Hand back" }));
    expect(onControlChange).toHaveBeenLastCalledWith("agent");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Handing back")).toBeInTheDocument();
  });

  it("leaves everything as it was when control is refused", async () => {
    const user = userEvent.setup();
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    const no = new Error("Somebody else has it");
    render(<AgentScreen onControlChange={() => Promise.reject(no)} />);
    await user.click(screen.getByRole("button", { name: "Take over" }));
    expect(screen.getByRole("button", { name: "Take over" })).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("The agent is in control")).toBeInTheDocument();
    expect(reported).toHaveBeenCalledWith(no);
  });

  it("gives places in the pixels of the remote screen, also from right to left and past its edge", async () => {
    const sent: AgentScreenInput[] = [];
    render(
      <div dir="rtl">
        <App sent={sent} />
      </div>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Take over" }));
    place(field());
    const mouse = { isPrimary: true, pointerType: "mouse", button: 0 };
    fireEvent.pointerDown(field(), { ...mouse, clientX: 100, clientY: 50 });
    fireEvent.pointerMove(field(), { ...mouse, clientX: 350, clientY: 175 });
    fireEvent.pointerUp(field(), { ...mouse, clientX: 900, clientY: 10 });
    fireEvent.wheel(field(), { clientX: 350, clientY: 175, deltaY: 60 });
    expect(short(sent)).toEqual([
      "pointerdown 0,0",
      "pointermove 500,250",
      "pointerup 999,0",
      "wheel 500,250",
    ]);
    expect(sent[0]).toMatchObject({ button: 0, pointerType: "mouse", shiftKey: false });
    // As far as the picture moves here, twice as far over there.
    expect(sent[3]).toMatchObject({ deltaX: 0, deltaY: 120 });
  });

  it("lets go of what is held down when control goes back, whoever takes it", async () => {
    const sent: AgentScreenInput[] = [];
    const props = { onInput: (input: AgentScreenInput) => sent.push(input) };
    const { rerender, unmount } = render(<AgentScreen control="person" {...props} />);
    const hold = () => {
      act(() => field().focus());
      fireEvent.keyDown(field(), { key: "Shift", code: "ShiftLeft", shiftKey: true });
      fireEvent.keyDown(field(), { key: "A", code: "KeyA", shiftKey: true });
      fireEvent.pointerDown(field(), { isPrimary: true, clientX: 0, clientY: 0 });
      sent.length = 0;
    };
    const releases = ["pointerup 0,0", "keyup A", "keyup Shift"];
    hold();
    // Its handler goes in the same moment.
    rerender(<AgentScreen control="agent" />);
    expect(short(sent)).toEqual(releases);
    rerender(<AgentScreen control="person" {...props} />);
    hold();
    fireEvent.blur(field());
    expect(short(sent)).toEqual(releases);
    hold();
    unmount();
    expect(short(sent)).toEqual(releases);
  });

  it("brings a key up by the name it went down with, and none that wasn't down", () => {
    const sent: AgentScreenInput[] = [];
    render(<AgentScreen control="person" onInput={(input) => sent.push(input)} />);
    fireEvent.keyDown(field(), { key: "A", code: "KeyA", shiftKey: true });
    fireEvent.keyUp(field(), { key: "a", code: "KeyA" });
    fireEvent.keyUp(field(), { key: "Enter", code: "Enter" });
    fireEvent.pointerUp(field(), { isPrimary: true });
    expect(short(sent)).toEqual(["keydown A", "keyup A"]);
  });

  it("takes every key but one, and that one leads out", async () => {
    const sent: AgentScreenInput[] = [];
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: a page with shortcuts of its own
      <div onKeyDown={onKeyDown}>
        <App sent={sent} />
      </div>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Take over" }));
    expect(field()).toHaveFocus();
    await user.keyboard("{Tab}{Escape}");
    expect(field()).toHaveFocus();
    expect(short(sent)).toEqual(["keydown Tab", "keyup Tab", "keydown Escape", "keyup Escape"]);
    sent.length = 0;
    await user.keyboard("{Control>}{Alt>}{Escape}{/Alt}{/Control}");
    expect(screen.getByRole("button", { name: "Hand back" })).toHaveFocus();
    expect(short(sent)).toEqual(["keydown Control", "keydown Alt", "keyup Alt", "keyup Control"]);
    expect(onKeyDown.mock.calls.filter(([event]) => event.target === field())).toEqual([]);
  });

  it("passes on what comes without keys as text, and keeps none of it", async () => {
    const sent: AgentScreenInput[] = [];
    render(<App sent={sent} actions={actions} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Take over" }));
    const log = slot("-log")?.textContent;
    await user.keyboard("hunter2");
    await user.paste("correct horse");
    const input = field() as HTMLTextAreaElement;
    fireEvent.keyDown(input, { key: "v", code: "KeyV", ctrlKey: true });
    // The V of a Russian keyboard: the browser pastes only if nobody prevents it.
    expect(fireEvent.keyDown(input, { key: "м", code: "KeyV", ctrlKey: true })).toBe(true);
    fireEvent.keyDown(input, { key: "Unidentified" });
    fireEvent.compositionStart(input);
    fireEvent.input(input, { target: { value: "に" }, isComposing: true });
    fireEvent.compositionEnd(input);
    fireEvent.input(input, { target: { value: "\n" } });
    expect(short(sent).slice(14)).toEqual([
      "text correct horse",
      "text に",
      "keydown Enter",
      "keyup Enter",
    ]);
    expect(input.value).toBe("");
    expect(slot("-log")?.textContent).toBe(log);
    expect(document.body.textContent).not.toMatch(/hunter2|correct horse/);
  });

  it("lets go of what is held before it passes on what is pasted or written with AltGr", async () => {
    const sent: AgentScreenInput[] = [];
    render(<AgentScreen control="person" onInput={(input) => sent.push(input)} />);
    const input = field();
    act(() => input.focus());
    fireEvent.keyDown(input, { key: "Control", code: "ControlLeft", ctrlKey: true });
    await userEvent.paste("correct horse");
    fireEvent.keyUp(input, { key: "Control", code: "ControlLeft" });
    expect(short(sent)).toEqual(["keydown Control", "keyup Control", "text correct horse"]);
    sent.length = 0;
    // Windows sends a Control of its own before AltGr.
    fireEvent.keyDown(input, { key: "Control", code: "ControlLeft", ctrlKey: true });
    fireEvent.keyDown(input, { key: "AltGraph", code: "AltRight", ctrlKey: true, altKey: true });
    fireEvent.keyDown(input, { key: "@", code: "KeyQ" });
    expect(short(sent)).toEqual(["keydown Control", "keyup Control", "keydown @"]);
  });

  it("sends a word that is still being composed before the press that leaves its field", () => {
    const sent: AgentScreenInput[] = [];
    render(<AgentScreen control="person" onInput={(input) => sent.push(input)} />);
    const input = field();
    fireEvent.compositionStart(input);
    fireEvent.input(input, { target: { value: "mira" }, isComposing: true });
    fireEvent.pointerDown(input, { isPrimary: true, clientX: 0, clientY: 0 });
    fireEvent.compositionEnd(input);
    expect(short(sent)).toEqual(["text mira", "pointerdown 0,0"]);
  });

  it("doesn't send the Enter that ends a composed word, which Safari marks by 229 alone", () => {
    const sent: AgentScreenInput[] = [];
    render(<AgentScreen control="person" onInput={(input) => sent.push(input)} />);
    fireEvent.keyDown(field(), { key: "Enter", code: "Enter", keyCode: 229 });
    expect(sent).toEqual([]);
  });

  it("has a second way out, for desktops that keep Ctrl+Alt+Escape for themselves", async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Take over" }));
    await user.keyboard("{Control>}{Shift>}{Escape}{/Shift}{/Control}");
    expect(screen.getByRole("button", { name: "Hand back" })).toHaveFocus();
  });

  it("shows whether the phone's keyboard is on, and begins without it each time", async () => {
    render(<App />);
    const user = userEvent.setup();
    const press = (name: string) => user.click(screen.getByRole("button", { name, hidden: true }));
    await press("Take over");
    const keyboard = () => screen.getByRole("button", { name: "Keyboard", hidden: true });
    expect(keyboard()).toHaveAttribute("aria-pressed", "false");
    await press("Keyboard");
    expect(keyboard()).toHaveAttribute("aria-pressed", "true");
    expect(field()).toHaveAttribute("inputmode", "text");
    await press("Hand back");
    await press("Take over");
    expect(field()).toHaveAttribute("inputmode", "none");
  });

  it("sends the Backspace of a phone's keyboard, which only takes something out of a field", async () => {
    const sent: AgentScreenInput[] = [];
    render(<App sent={sent} />);
    const user = userEvent.setup();
    const press = (name: string) => user.click(screen.getByRole("button", { name, hidden: true }));
    await press("Take over");
    await press("Keyboard");
    const input = field() as HTMLTextAreaElement;
    sent.length = 0;
    // As such a keyboard writes and deletes: what it finds before the caret, and no key.
    fireEvent.input(input, { target: { value: `${input.value}42` } });
    for (const _ of [1, 2]) fireEvent.input(input, { target: { value: input.value.slice(0, -1) } });
    expect(short(sent)).toEqual([
      "text 42",
      "keydown Backspace",
      "keyup Backspace",
      "keydown Backspace",
      "keyup Backspace",
    ]);
  });

  it("shows an earlier action in place of the live screen, without letting anything out", async () => {
    const onValueChange = vi.fn();
    render(<App actions={actions} onValueChange={onValueChange} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Take over" }));
    await user.click(screen.getByRole("button", { name: /3 actions/ }));
    const list = within(screen.getByRole("list"));
    expect(list.getAllByRole("listitem")).toHaveLength(3);
    // One without a picture has nothing to show.
    expect(list.getAllByRole("button")).toHaveLength(2);
    const first = list.getByRole("button", { name: /Opened the booking page/ });
    await user.click(first);
    expect(onValueChange).toHaveBeenLastCalledWith("a");
    await arrive("/a.png");
    expect(screen.getByRole("img", { name: "Opened the booking page" })).toHaveAttribute(
      "src",
      "/a.png",
    );
    expect(first).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Earlier: Opened the booking page")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    // A live picture that comes meanwhile isn't of that action.
    await user.click(screen.getByRole("button", { name: "Back to live" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await arrive("/1.png");
    expect(live()).toHaveAttribute("src", "/1.png");
    expect(field()).toBeInTheDocument();
  });

  it("never shows another picture for one that can't be loaded", async () => {
    render(<AgentScreen src="/1.png" alt="A booking form" actions={actions} value="a" />);
    await break_("/a.png");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("There is no picture of this")).toBeInTheDocument();
  });

  it("goes on live when the action that is looked at leaves the list", () => {
    const { rerender } = render(<AgentScreen src="/1.png" actions={actions} value="a" />);
    expect(slot("")).toHaveAttribute("data-state", "past");
    rerender(<AgentScreen src="/1.png" actions={actions.slice(1)} value="a" />);
    expect(slot("")).toHaveAttribute("data-state", "agent");
  });

  it("asks for a person in words, and says aloud who is in control", () => {
    vi.useFakeTimers();
    const hear = () => act(() => vi.advanceTimersByTime(700));
    const { rerender } = render(<AgentScreen onControlChange={() => {}} />);
    hear();
    expect(spoken()).toBe("");
    rerender(<AgentScreen status="waiting" request="Enter the code" onControlChange={() => {}} />);
    hear();
    expect(slot("-words")).toHaveTextContent("Enter the code");
    expect(spoken()).toBe("Enter the code");
    // The next thing it needs, though it waits all the while.
    rerender(<AgentScreen status="waiting" request="Choose a card" onControlChange={() => {}} />);
    hear();
    expect(spoken()).toBe("Choose a card");
    rerender(<AgentScreen status="waiting" control="person" onControlChange={() => {}} />);
    hear();
    expect(spoken()).toBe("You are in control");
    expect(slot("-status")).toHaveTextContent("Paused");
    rerender(<AgentScreen onControlChange={() => {}} />);
    hear();
    expect(spoken()).toBe("The agent is in control");
    rerender(<AgentScreen status="done" onControlChange={() => {}} />);
    hear();
    expect(spoken()).toBe("Done");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the focus when the run ends under it", () => {
    const props = { onInput: () => {}, control: "person" } as const;
    const { rerender } = render(<AgentScreen {...props} />);
    act(() => field().focus());
    rerender(<AgentScreen {...props} status="stopped" />);
    expect(screen.getByRole("group", { name: "The agent’s screen" })).toHaveFocus();
  });

  it("has a Stop that is busy until its promise settles", async () => {
    let settle = () => {};
    const onStop = vi.fn(() => new Promise<void>((resolve) => (settle = resolve)));
    render(<AgentScreen address="tables.example/book" onStop={onStop} />);
    const stop = screen.getByRole("button", { name: "Stop" });
    await userEvent.click(stop);
    expect(stop).toHaveAttribute("aria-busy", "true");
    await act(async () => settle());
    expect(stop).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("Address: tables.example/book")).toBeInTheDocument();
  });

  it("is one button as a thumbnail, named by what is on it and how it stands", async () => {
    const onClick = vi.fn();
    render(
      <AgentScreen
        variant="thumbnail"
        src="/1.png"
        alt="A booking form"
        status="waiting"
        control="agent"
        onControlChange={() => {}}
        onClick={onClick}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "A booking form Waiting for you" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("says what it is as a thumbnail that has no picture or no words for it", async () => {
    const { rerender } = render(
      <AgentScreen variant="thumbnail" status="pending" alt="A booking form" />,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("The agent’s screen Connecting");
    rerender(<AgentScreen variant="thumbnail" src="/1.png" />);
    await arrive("/1.png");
    expect(screen.getByRole("button")).toHaveAccessibleName("The agent’s screen Working");
  });

  it("doesn't write the log again for each picture, and writes nothing while it is closed", async () => {
    // Every row with a time asks for it as it is written.
    const written = vi.spyOn(Date.prototype, "toISOString");
    // New objects each time, as most apps make them.
    const at = (src: string) => (
      <AgentScreen src={src} locale="en-GB" actions={actions.map((action) => ({ ...action }))} />
    );
    const { rerender } = render(at("/1.png"));
    expect(written).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /3 actions/ }));
    expect(written).toHaveBeenCalled();
    written.mockClear();
    rerender(at("/2.png"));
    expect(written).not.toHaveBeenCalled();
  });

  it("takes a video in place of pictures, and keeps it while an earlier action is shown", () => {
    const parts = (value: string | null) => (
      <AgentScreen actions={actions} value={value} label="Browser">
        <AgentScreenLog defaultOpen />
        <AgentScreenView>
          <video aria-label="Stream" muted />
        </AgentScreenView>
        <AgentScreenBar actions={<button type="button">Copy link</button>} />
      </AgentScreen>
    );
    const { rerender } = render(parts(null));
    const video = document.querySelector("video");
    expect(slot("-missing")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    rerender(parts("a"));
    expect(document.querySelector("video")).toBe(video);
    expect(slot("-live")).toHaveClass("invisible");
  });

  it("writes the time of an action, and survives a wrong one", () => {
    render(
      <AgentScreen
        actions={[...actions, { id: "d", label: "Paid", time: "yesterday" }]}
        locale="en-GB"
        timeZone="Europe/Berlin"
      >
        <AgentScreenLog defaultOpen />
      </AgentScreen>,
    );
    expect(screen.getByText("11:12:05").closest("time")).toHaveAttribute(
      "datetime",
      "2026-05-04T09:12:05.000Z",
    );
    expect(document.querySelectorAll("time")).toHaveLength(2);
  });
});
