import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { Typewriter } from "./typewriter.js";

testEffectContract({
  slug: "typewriter",
  render: (props) => <Typewriter text={["ab", "cd"]} {...props} />,
  continuous: "after-first",
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-typewriter]") as HTMLElement;
/** The copy people see. */
const visible = () => root().querySelector<HTMLElement>("[aria-hidden]") as HTMLElement;
/** What screen readers read. */
const said = () => root().querySelector(".sr-only")?.textContent;
/** One of its custom properties, on the root or on a piece. */
const read = (el: HTMLElement | undefined, name: string) =>
  el?.style.getPropertyValue(`--glowyx-typewriter-${name}`);
/** The span whose own animation is the clock. */
const clock = () => root().querySelector<HTMLElement>("[data-phase]") as HTMLElement;
const letters = () => [...clock().querySelectorAll<HTMLElement>("[data-typewriter-letter]")];
/** The clock comes to its end. */
const tick = () => fireEvent.animationEnd(clock());
/** Phase and text, such as "type ab". */
const now = () => `${clock().dataset.phase} ${clock().textContent}`;
const onScreen = (is: boolean) => act(() => triggerIntersection(root(), is));
const tab = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  fireEvent(document, new Event("visibilitychange"));
};

// Without a running animation, a reveal is done as soon as it is mounted.
beforeEach(() => setAnimations([{ animationName: "any" }]));
afterEach(() => void Reflect.deleteProperty(document, "visibilityState"));

describe("Typewriter", () => {
  it("says the whole text once, and types exactly that", () => {
    const { rerender } = render(<Typewriter text="Hi, you" />);
    expect(said()).toBe("Hi, you");
    expect(clock().textContent).toBe("Hi, you");
    expect(letters()).toHaveLength(8);
    expect(letters()[0]).toBeEmptyDOMElement();
    rerender(<Typewriter text={["ab", "cd"]} />);
    expect(said()).toBe("ab, cd");
    rerender(<Typewriter text={["ab", "cd"]} label="Names" />);
    expect(said()).toBe("Names");
    expect(clock().textContent).toBe("ab");
  });

  it("names its heading once", () => {
    render(
      <h1>
        <Typewriter text="Hi, you" />
      </h1>,
    );
    expect(screen.getByRole("heading", { name: "Hi, you" })).toBeInTheDocument();
  });

  it("types, erases and types the next one", () => {
    render(<Typewriter text={["ab", "cd"]} />);
    expect(now()).toBe("type ab");
    for (const letter of letters()) fireEvent.animationEnd(letter);
    expect(now()).toBe("type ab");
    tick();
    expect(now()).toBe("erase ab");
    tick();
    expect(now()).toBe("type cd");
    tick();
    tick();
    expect(now()).toBe("type ab");
  });

  it("times each phase", () => {
    const { rerender } = render(<Typewriter text={["ab", "cd"]} />);
    expect(read(clock(), "total")).toBe("2.4167s");
    tick();
    expect(read(clock(), "total")).toBe("0.3542s");
    rerender(<Typewriter text="Hi, you" />);
    expect(read(clock(), "total")).toBe("2.4333s");
    rerender(<Typewriter text={["ab", "cd"]} delay={1} />);
    expect(read(clock(), "total")).toBe("3.4167s");
    expect(read(root(), "delay")).toBe("1s");
    tick();
    expect(read(root(), "delay")).toBe("0s");
    tick();
    expect([now(), read(clock(), "total"), read(root(), "delay")]).toEqual([
      "type cd",
      "2.4167s",
      "0s",
    ]);
  });

  it("shows the text whole while it is paused, and holds it before going on", () => {
    const { rerender } = render(<Typewriter text={["ab", "cd"]} />);
    onScreen(true);
    tick();
    rerender(<Typewriter text={["ab", "cd"]} paused />);
    expect(now()).toBe("hold ab");
    expect(root()).toHaveAttribute("data-paused", "asked");
    rerender(<Typewriter text={["ab", "cd"]} />);
    expect(now()).toBe("hold ab");
    expect(read(clock(), "total")).toBe("2s");
    expect(root()).not.toHaveAttribute("data-paused");
    tick();
    expect(now()).toBe("erase ab");
  });

  it("is whole from the first render when it starts paused", () => {
    const paused = renderToString(<Typewriter text={["ab", "cd"]} paused />);
    expect(paused).toContain('data-phase="hold"');
    expect(paused).toContain('data-paused="asked"');
    const plain = renderToString(<Typewriter text={["ab", "cd"]} />);
    expect(plain).toContain('data-phase="type"');
    // With the quotation mark: the CSS in it names the attribute too.
    expect(plain).not.toContain('data-paused="');
  });

  it("waits off screen from the second text on", () => {
    render(<Typewriter text={["ab", "cd"]} />);
    onScreen(true);
    tick();
    tick();
    expect(root()).not.toHaveAttribute("data-paused");
    onScreen(false);
    expect(root()).toHaveAttribute("data-paused", "");
    onScreen(true);
    expect(root()).not.toHaveAttribute("data-paused");
    tab("hidden");
    expect(root()).toHaveAttribute("data-paused", "");
    tab("visible");
    expect(root()).not.toHaveAttribute("data-paused");
  });

  it("goes on where the first text ended before the script came", () => {
    setAnimations([]);
    render(<Typewriter text={["ab", "cd"]} />);
    expect(now()).toBe("hold ab");
    expect(root()).not.toHaveAttribute("data-reveal");
    onScreen(false);
    expect(now()).toBe("type ab");
    expect(root()).toHaveAttribute("data-reveal", "armed");
  });

  it("stops on the last text without a loop", () => {
    const { rerender } = render(<Typewriter text={["ab", "cd"]} loop={false} />);
    expect(root().querySelector("[data-typewriter-final]")?.textContent).toBe("cd");
    expect(letters().at(-1)).toHaveAttribute("data-last", "hold");
    tick();
    tick();
    expect(now()).toBe("type cd");
    expect(letters().at(-1)).toHaveAttribute("data-last", "rest");
    tick();
    expect(now()).toBe("whole cd");
    tick();
    expect(now()).toBe("whole cd");
    rerender(<Typewriter text={["ab", "cd"]} />);
    expect(root().querySelector("[data-typewriter-final]")).toBeNull();
    expect(now()).toBe("hold cd");
    tick();
    expect(now()).toBe("erase cd");
  });

  it.each([0, Number.NaN])(
    "never holds for less than a clock can say, at interval %s",
    (interval) => {
      const { rerender } = render(<Typewriter text={["ab", "cd"]} interval={interval} paused />);
      rerender(<Typewriter text={["ab", "cd"]} interval={interval} />);
      expect(now()).toBe("hold ab");
      expect(read(clock(), "total")).toBe("0.001s");
    },
  );

  it("stops for breath only before a space", () => {
    render(<Typewriter text="Version 0.2.0 is out. Get it" />);
    const slow = letters()
      .slice(1)
      .filter((letter) => !["", "1"].includes(read(letter, "for") ?? ""));
    expect(slow.map((letter) => [letter.textContent, read(letter, "for")])).toEqual([[".", "10"]]);
  });

  it("goes faster in a long text, and twice as fast at speed 2", () => {
    const { rerender } = render(<Typewriter text="ab" />);
    expect(read(root(), "tick")).toBe("0.0417s");
    rerender(<Typewriter text="ab" speed={2} />);
    expect(read(root(), "tick")).toBe("0.0208s");
    const long = "a".repeat(200);
    rerender(<Typewriter text={long} />);
    expect([read(root(), "tick"), read(clock(), "total")]).toEqual(["0.0144s", "4.6s"]);
    rerender(<Typewriter text={long} speed={2} />);
    expect([read(root(), "tick"), read(clock(), "total")]).toEqual(["0.0072s", "3.1s"]);
  });

  it("takes any number of colours", () => {
    render(<Typewriter text="ab" colors={["red"]} />);
    expect([read(root(), "front"), read(root(), "light")]).toEqual(["red", "red"]);
  });

  it("starts again with a new text", () => {
    const { rerender } = render(<Typewriter text={["ab", "cd"]} />);
    tick();
    expect(now()).toBe("erase ab");
    rerender(<Typewriter text={["ef", "gh"]} />);
    expect(now()).toBe("type ef");
  });

  it("types one text again when it comes back, if replay is set", () => {
    const { rerender } = render(<Typewriter text="ab" replay />);
    const state = () => root().getAttribute("data-reveal");
    onScreen(true);
    tick();
    expect(state()).toBe("done");
    onScreen(false);
    expect(state()).toBe("armed");
    onScreen(true);
    expect(state()).toBe("playing");

    rerender(<Typewriter text="ab" replay paused />);
    expect(now()).toBe("whole ab");
    rerender(<Typewriter text="ab" replay />);
    expect([now(), state()]).toEqual(["whole ab", null]);
    onScreen(false);
    expect([now(), state()]).toEqual(["type ab", "armed"]);
    onScreen(true);
    expect(state()).toBe("playing");
  });

  it("goes on with several texts as if replay weren't there", () => {
    render(<Typewriter text={["ab", "cd"]} replay />);
    onScreen(true);
    tick();
    tick();
    onScreen(false);
    expect(now()).toBe("type cd");
    expect(root()).toHaveAttribute("data-paused", "");
  });

  it("keeps an accent, an emoji and an Arabic word in one piece", () => {
    const pieces = () =>
      letters()
        .slice(1)
        .map((letter) => letter.textContent);
    const { rerender } = render(<Typewriter text="né a👩‍👧!" />);
    expect(pieces()).toEqual(["n", "é", " ", "a👩‍👧!"]);
    expect(clock().firstElementChild).toHaveAttribute("dir", "ltr");
    rerender(<Typewriter text="مرحبا 12" />);
    expect(pieces()).toEqual(["مرحبا", " ", "12"]);
    expect(clock().firstElementChild).not.toHaveAttribute("dir");
  });

  it("puts the caret on the side the text goes on from, right to left too", () => {
    render(<Typewriter text="مرحبا 12,480.50! Glowyx 12" />);
    // Whether each has its caret on the left. A number after an Arabic word goes on to the left.
    expect(
      letters().map((letter) => [letter.textContent, letter.hasAttribute("data-rtl")]),
    ).toEqual([
      ["", true],
      ["مرحبا", true],
      [" ", true],
      ["12,480.50!", true],
      [" ", true],
      ["Glowyx", false],
      [" ", false],
      ["12", false],
    ]);
  });

  it.each([["an empty text", ""] as const, ["no texts", []] as const])(
    "stands with nothing to type: %s",
    (_, text) => {
      render(<Typewriter text={text} />);
      expect(letters()).toHaveLength(1);
      expect(letters()[0]).toBeEmptyDOMElement();
      expect(read(clock(), "total")).toBe("1.9333s");
    },
  );

  it("is one text when the list has one", () => {
    render(<Typewriter text={["a"]} />);
    expect(root().querySelector("[data-typewriter-size]")).toBeNull();
    tick();
    expect(root()).toHaveAttribute("data-reveal", "done");
  });

  it("has no caret when it is told so", () => {
    const { rerender } = render(<Typewriter text="ab" />);
    expect(root()).toHaveAttribute("data-caret");
    rerender(<Typewriter text="ab" caret={false} />);
    expect(root()).not.toHaveAttribute("data-caret");
  });

  it("starts each text of a cycle at the start of its room, unless it is told otherwise", () => {
    const { rerender } = render(<Typewriter text={["ab", "cd"]} />);
    expect(root()).toHaveClass("text-start", "indent-0");
    rerender(<Typewriter text={["ab", "cd"]} className="text-center" />);
    expect(root()).toHaveClass("text-center");
    expect(root()).not.toHaveClass("text-start");
    rerender(<Typewriter text="ab" />);
    expect(root()).not.toHaveClass("text-start");
  });

  it("changes no quotation mark on the page", () => {
    const html = renderToString(<Typewriter text="ab" />);
    expect(html).not.toMatch(/(open|close)-quote/);
  });

  it("keeps a link's underline under every piece", () => {
    render(<Typewriter text={["ab", "cd"]} />);
    for (const piece of [root(), visible(), clock()]) {
      expect(piece).toHaveClass("[text-decoration:inherit]");
    }
  });
});
