import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CallControls,
  CallGrid,
  type CallGridProps,
  type CallPerson,
  CallTile,
} from "./call-grid.js";

type Kind = "audio" | "video";
let tracks = 0;

/** jsdom has no streams. */
class FakeStream extends EventTarget {
  list: { kind: Kind; id: string }[];
  constructor(...kinds: Kind[]) {
    super();
    this.list = kinds.map((kind) => ({ kind, id: String(++tracks) }));
  }
  getTracks() {
    return this.list;
  }
  add(kind: Kind) {
    this.list = [...this.list, { kind, id: String(++tracks) }];
    this.dispatchEvent(new Event("addtrack"));
  }
}
const streamOf = (...kinds: Kind[]) => {
  const fake = new FakeStream(...kinds);
  return { fake, stream: fake as unknown as MediaStream };
};
const both = () => streamOf("audio", "video").stream;

/** Each element with every stream it was given, `null` for none. */
let given: { element: HTMLMediaElement; stream: unknown }[] = [];
const held = new WeakMap<HTMLMediaElement, unknown>();
const givenTo = (element: Element | null) =>
  given.filter((one) => one.element === element).map(({ stream }) => stream);

const refusal = () => Promise.reject(new DOMException("No press yet", "NotAllowedError"));
const play = vi.spyOn(HTMLMediaElement.prototype, "play");

beforeEach(() => {
  vi.useFakeTimers();
  given = [];
  play.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(HTMLMediaElement.prototype, "srcObject", {
    configurable: true,
    get(this: HTMLMediaElement) {
      return held.get(this) ?? null;
    },
    set(this: HTMLMediaElement, stream: unknown) {
      held.set(this, stream);
      given.push({ element: this, stream });
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
});

const names: Record<string, string> = {
  a: "Ada Lovelace",
  b: "Ben Okafor",
  c: "Chiara Rossi",
  d: "Dev Patel",
  e: "Elif Kaya",
};
const crowd = (ids: string, more: Record<string, Partial<CallPerson>> = {}): CallPerson[] =>
  [...ids].map((id) => ({ id, name: names[id] ?? `Guest ${id}`, ...more[id] }));

const tiles = () => screen.queryAllByRole("group").map((tile) => tile.textContent);
const tile = (name: string | RegExp) => screen.getByRole("group", { name });
const video = (name: string | RegExp) => tile(name).querySelector("video") as HTMLVideoElement;
const large = () => document.querySelector("[data-large]");
const news = () => screen.getByRole("status").textContent;
const later = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

const Grid = (props: Partial<CallGridProps>) => <CallGrid people={[]} {...props} />;

describe("CallGrid", () => {
  it("is a list of people that says how each of them is", () => {
    render(
      <Grid
        people={crowd("abcd", {
          a: { self: true, muted: true },
          b: { speaking: true },
          c: { cameraOff: true, connection: "poor" },
          d: { connection: "lost", speaking: true },
        })}
      />,
    );
    const list = screen.getByRole("list", { name: "People in the call" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    tile("Ada Lovelace (you), muted");
    tile("Ben Okafor, speaking");
    tile("Chiara Rossi, camera off, poor connection");
    tile("Dev Patel, connection lost");
  });

  it("keeps everybody's tile, the element itself, when somebody speaks or is pinned", () => {
    const { rerender } = render(<Grid people={crowd("abc")} />);
    const before = screen.getAllByRole("listitem");
    rerender(<Grid people={crowd("abc", { c: { speaking: true } })} />);
    rerender(<Grid people={crowd("abc", { c: { speaking: true } })} pinned="b" />);
    const after = screen.getAllByRole("listitem");
    expect(after).toHaveLength(3);
    after.forEach((item, index) => {
      expect(item).toBe(before[index]);
    });
    expect(large()).toBe(after[1]);
  });

  it("mirrors one's own camera and nothing else", () => {
    const people = crowd("ab", {
      a: { self: true, stream: both(), screen: both() },
      b: { stream: both(), screen: both() },
    });
    render(<Grid people={people} />);
    expect(video(/^Ada Lovelace \(you\)/)).toHaveClass("-scale-x-100");
    expect(video("Your screen")).not.toHaveClass("-scale-x-100");
    expect(video(/^Ben Okafor$/)).not.toHaveClass("-scale-x-100");
    expect(video("Ben Okafor’s screen")).toHaveClass("object-contain");
    expect(video("Ben Okafor’s screen")).not.toHaveClass("-scale-x-100");
  });

  it("never plays one's own sound, and plays everybody else's, seen or not", () => {
    const people = crowd("abcde").map((person) => ({
      ...person,
      stream: both(),
      self: person.id === "a",
    }));
    const { container } = render(<Grid people={people} max={2} />);
    expect(screen.getAllByRole("group")).toHaveLength(1);
    const sounds = [...container.querySelectorAll("audio")].map((audio) => audio.srcObject);
    expect(sounds).toEqual(people.slice(1).map(({ stream }) => stream));
    for (const picture of container.querySelectorAll("video")) expect(picture.muted).toBe(true);
  });

  it("plays nothing when it is silent", () => {
    const { container } = render(<Grid people={crowd("ab", { b: { stream: both() } })} silent />);
    expect(container.querySelector("video")).not.toBeNull();
    expect(container.querySelector("audio")).toBeNull();
    expect(play).not.toHaveBeenCalled();
  });

  it("gives a stream to an element once, however often it renders", () => {
    const { fake, stream } = streamOf("audio", "video");
    const at = (speaking: boolean, now: MediaStream) => (
      <Grid people={crowd("ab", { b: { stream: now, speaking } })} />
    );
    const { rerender } = render(at(false, stream));
    rerender(at(true, stream));
    // The same tracks in a new stream, as many apps make one in each render.
    const wrapped = new FakeStream();
    wrapped.list = fake.list;
    rerender(at(true, wrapped as unknown as MediaStream));
    expect(givenTo(video(/^Ben/))).toEqual([stream]);
    expect(play).toHaveBeenCalledTimes(1);

    const other = both();
    rerender(at(true, other));
    expect(givenTo(video(/^Ben/))).toEqual([stream, other]);
  });

  it("shows the camera of a stream that is filled later", () => {
    const { fake, stream } = streamOf();
    render(<Grid people={crowd("ab", { b: { stream } })} />);
    expect(video(/^Ben/)).toHaveClass("invisible");
    act(() => fake.add("video"));
    expect(video(/^Ben/)).not.toHaveClass("invisible");
    expect(play).not.toHaveBeenCalled();
    act(() => fake.add("audio"));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("lets go of the streams when a camera goes off and when it is taken away", () => {
    const people = (cameraOff: boolean) => crowd("ab", { b: { stream: both(), cameraOff } });
    const { rerender, unmount, container } = render(<Grid people={people(false)} />);
    const picture = video(/^Ben/);
    const sound = container.querySelector("audio") as HTMLAudioElement;
    rerender(<Grid people={people(true)} />);
    expect(tile(/^Ben/).querySelector("video")).toBeNull();
    expect(picture.srcObject).toBeNull();
    expect(sound.srcObject).not.toBeNull();
    unmount();
    expect(sound.srcObject).toBeNull();
  });

  it("has its streams in StrictMode too", () => {
    render(
      <StrictMode>
        <Grid people={crowd("ab", { b: { stream: both() } })} />
      </StrictMode>,
    );
    expect(video(/^Ben/).srcObject).not.toBeNull();
  });

  it("draws an element of the calling library in place of a stream", () => {
    render(
      <Grid people={crowd("a", { a: { self: true, stream: <canvas data-testid="own" /> } })} />,
    );
    expect(screen.getByTestId("own").parentElement).toHaveClass("-scale-x-100");
  });

  it("shows eight of ten and a count", () => {
    const onMoreClick = vi.fn();
    const people = crowd("abcdefghij");
    const { rerender } = render(<Grid people={people} />);
    expect(screen.getAllByRole("group")).toHaveLength(8);
    expect(screen.getAllByRole("listitem").at(-1)).toHaveTextContent("2 more people");
    rerender(<Grid people={people} onMoreClick={onMoreClick} />);
    fireEvent.click(screen.getByRole("button", { name: "2 more people" }));
    expect(onMoreClick).toHaveBeenCalledTimes(1);
  });

  it("says once who came and who went within two seconds", async () => {
    const { rerender } = render(<Grid people={crowd("ab")} />);
    await later(3000);
    expect(news()).toBe("");
    rerender(<Grid people={crowd("abc")} />);
    await later(1000);
    rerender(<Grid people={crowd("abcd")} />);
    rerender(<Grid people={crowd("acde")} />);
    expect(news()).toBe("");
    await later(1100);
    expect(news()).toBe("Chiara Rossi, Dev Patel and Elif Kaya joined. Ben Okafor left.");
  });

  it("says who shares a screen, but not who speaks, nor what one does oneself", async () => {
    const { rerender } = render(<Grid people={crowd("ab", { a: { self: true } })} />);
    rerender(
      <Grid
        people={crowd("ab", {
          a: { self: true, screen: both(), muted: true },
          b: { speaking: true },
        })}
      />,
    );
    await later(3000);
    expect(news()).toBe("");
    rerender(<Grid people={crowd("ab", { a: { self: true }, b: { screen: both() } })} />);
    await later(2100);
    expect(news()).toBe("Ben Okafor shares a screen.");
    rerender(<Grid people={crowd("ab", { a: { self: true } })} />);
    await later(2100);
    expect(news()).toBe("Ben Okafor stopped sharing.");
  });

  it("pins by itself, or asks its owner", () => {
    const onPinnedChange = vi.fn();
    const { rerender } = render(<Grid people={crowd("abc")} onPinnedChange={onPinnedChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Pin Ben Okafor" }));
    expect(onPinnedChange).toHaveBeenLastCalledWith("b");
    expect(large()).toHaveTextContent("Ben Okafor");
    fireEvent.click(screen.getByRole("button", { name: "Unpin Ben Okafor" }));
    expect(onPinnedChange).toHaveBeenLastCalledWith(null);
    expect(large()).toBeNull();

    rerender(<Grid key="owned" people={crowd("abc")} pinned={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Pin Ben Okafor" }));
    expect(large()).toBeNull();
  });

  it("has no button to pin someone who is alone, in a strip, or when there shall be none", () => {
    const { rerender } = render(<Grid people={crowd("a")} />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Grid people={crowd("ab")} layout="strip" />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Grid people={crowd("ab")} showPinButton={false} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("asks for a press when the browser refuses the sound, and keeps the focus", async () => {
    play.mockImplementation(refusal);
    const { container } = render(
      <Grid people={crowd("abc", { b: { stream: both() }, c: { stream: both() } })} />,
    );
    await later(0);
    const hear = screen.getByRole("button", { name: "Press to hear" });
    play.mockClear().mockResolvedValue(undefined);
    hear.focus();
    fireEvent.click(hear);
    await later(0);
    expect(play).toHaveBeenCalledTimes(2);
    expect(hear).not.toBeInTheDocument();
    expect(container.firstChild).toHaveFocus();
  });

  it("doesn't ask when a stream was only replaced", async () => {
    play.mockImplementation(() => Promise.reject(new DOMException("Replaced", "AbortError")));
    render(<Grid people={crowd("ab", { b: { stream: both() } })} />);
    await later(0);
    expect(screen.queryByRole("button", { name: "Press to hear" })).toBeNull();
  });

  it("plays on the loudspeaker it is told, and goes back to the computer's own", () => {
    const setSinkId = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(HTMLMediaElement.prototype, "setSinkId", {
      configurable: true,
      value: setSinkId,
    });
    const people = crowd("ab", { b: { stream: both() } });
    const { rerender } = render(<Grid people={people} />);
    expect(setSinkId).not.toHaveBeenCalled();
    rerender(<Grid people={people} outputDevice="headset" />);
    rerender(<Grid people={people} />);
    Reflect.deleteProperty(HTMLMediaElement.prototype, "setSinkId");
    expect(setSinkId.mock.calls).toEqual([["headset"], [""]]);
  });

  it("hands each tile's props to renderTile", () => {
    render(
      <Grid
        people={crowd("ab")}
        renderTile={(person, props) => (
          <CallTile {...props}>
            <button type="button">Options for {person.name}</button>
          </CallTile>
        )}
      />,
    );
    expect(within(tile("Ben Okafor")).getAllByRole("button")).toHaveLength(2);
  });

  it("speaks another language", () => {
    render(
      <Grid
        people={crowd("ab", { a: { self: true } })}
        label="Personen im Gespräch"
        labels={{ self: (name) => `${name} (Sie)`, tile: ({ name }) => `Kachel ${name}` }}
      />,
    );
    expect(screen.getByRole("list", { name: "Personen im Gespräch" })).toHaveTextContent("(Sie)");
    tile("Kachel Ben Okafor");
  });

  it("says when nobody is there, and is drawn whole by a server", () => {
    render(<Grid people={[]} />);
    expect(screen.getByRole("list")).toHaveTextContent("Nobody is here yet");
    const html = renderToString(
      <Grid people={crowd("abc", { b: { screen: both() } })} layout="speaker" />,
    );
    expect(html).toContain("Ada Lovelace");
    expect(html.match(/data-large/g)).toHaveLength(1);
  });

  it("passes on its ref, its class and its props", () => {
    const ref = createRef<HTMLDivElement>();
    render(<CallGrid ref={ref} people={crowd("a")} className="h-96" id="call" />);
    expect(ref.current).toHaveAttribute("id", "call");
    expect(ref.current).toHaveClass("h-96");
    expect(ref.current).not.toHaveClass("h-full");
    expect(tiles()).toHaveLength(1);
  });
});

describe("CallTile", () => {
  it("plays the sound itself when it stands alone", () => {
    const [ben] = crowd("b", { b: { stream: both() } }) as [CallPerson];
    const { container, rerender } = render(<CallTile person={ben} />);
    expect(container.querySelector("audio")).not.toBeNull();
    rerender(<CallTile person={ben} silent />);
    expect(container.querySelector("audio")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("plays the sound of what it draws, so that a camera and a screen aren't heard twice", () => {
    const [ben] = crowd("b", { b: { stream: both(), screen: both() } }) as [CallPerson];
    const { container } = render(
      <>
        <CallTile person={ben} />
        <CallTile person={ben} screen />
      </>,
    );
    const sounds = [...container.querySelectorAll("audio")].map((audio) => audio.srcObject);
    expect(sounds).toEqual([ben.stream, ben.screen]);
  });

  it("can leave one's own picture as it is, for the camera on a phone's back", () => {
    const [ada] = crowd("a", { a: { self: true, mirrored: false, stream: both() } }) as [
      CallPerson,
    ];
    render(<CallTile person={ada} />);
    expect(video(/Ada/)).not.toHaveClass("-scale-x-100");
  });
});

describe("CallControls", () => {
  const button = (name: string) => screen.getByRole("button", { name });

  it("shows a button for each thing it is given, and says what a press does", () => {
    const onMicrophoneChange = vi.fn();
    const { rerender } = render(<CallControls onMicrophoneChange={onMicrophoneChange} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    const microphone = button("Turn microphone off");
    fireEvent.click(microphone);
    expect(onMicrophoneChange).toHaveBeenLastCalledWith(false);
    expect(button("Turn microphone on")).toBe(microphone);

    rerender(
      <CallControls
        onMicrophoneChange={onMicrophoneChange}
        onCameraChange={vi.fn()}
        onScreenChange={vi.fn()}
        more={<button type="button">More</button>}
        onHangUp={vi.fn()}
      />,
    );
    expect(
      within(screen.getByRole("group", { name: "Call controls" }))
        .getAllByRole("button")
        .map((one) => one.getAttribute("aria-label") ?? one.textContent),
    ).toEqual(["Turn microphone on", "Turn camera off", "Share your screen", "More", "Hang up"]);
  });

  it("leaves the state to its owner", () => {
    render(<CallControls microphone={false} onMicrophoneChange={vi.fn()} />);
    fireEvent.click(button("Turn microphone on"));
    button("Turn microphone on");
  });

  it("waits for a promise, and turns only when it is kept", async () => {
    let settle = { keep: () => {}, refuse: (_: Error) => {} };
    const onScreenChange = vi.fn(
      () =>
        new Promise<void>((keep, refuse) => {
          settle = { keep, refuse };
        }),
    );
    render(<CallControls onScreenChange={onScreenChange} />);
    fireEvent.click(button("Share your screen"));
    expect(button("Share your screen")).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button("Share your screen"));
    expect(onScreenChange).toHaveBeenCalledTimes(1);
    await act(async () => settle.keep());
    expect(button("Stop sharing your screen")).not.toHaveAttribute("aria-busy");
  });

  it("stays as it was when a promise is broken, and hands the error on", async () => {
    const heard = vi.fn();
    process.on("unhandledRejection", heard);
    vi.useRealTimers();
    render(<CallControls onScreenChange={() => Promise.reject(new Error("Refused"))} />);
    await act(async () => {
      fireEvent.click(button("Share your screen"));
      await new Promise((done) => setTimeout(done, 20));
    });
    process.off("unhandledRejection", heard);
    expect(button("Share your screen")).not.toHaveAttribute("aria-busy");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("can always be left, also while the rest is out of use", () => {
    const onHangUp = vi.fn();
    render(<CallControls disabled onCameraChange={vi.fn()} onHangUp={onHangUp} />);
    expect(button("Turn camera off")).toBeDisabled();
    fireEvent.click(button("Hang up"));
    expect(onHangUp).toHaveBeenCalledTimes(1);
  });
});
