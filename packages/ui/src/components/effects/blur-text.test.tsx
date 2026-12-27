import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { cobalt, coral, deepen } from "../../lib/glow.js";
import { BlurText, type BlurTextProps } from "./blur-text.js";

testEffectContract({
  slug: "blur-text",
  render: (props) => <BlurText {...props}>Every word finds its edge</BlurText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-blur-text]") as HTMLElement;
const copy = () => root().querySelector("[data-blur-text-copy]") as HTMLElement;
const all = (piece: "word" | "gap") => [
  ...root().querySelectorAll<HTMLElement>(`[data-blur-text-${piece}]`),
];
const value = (name: string, el = root()) =>
  el.style.getPropertyValue(`--glowyx-blur-text-${name}`);
const state = () => root().getAttribute("data-reveal");
const see = (on: boolean) => act(() => triggerIntersection(root(), on));
const end = (el: Element | undefined) =>
  fireEvent.animationEnd(el as Element, { animationName: "glowyx-blur-text-focus" });

describe("BlurText", () => {
  // jsdom answers "none", which the hook takes for a reveal that has ended.
  beforeEach(() => setAnimations([{ animationName: "any" }]));

  it("is read once, as the plain text", () => {
    const name = "Ana";
    render(
      <h1>
        <BlurText>
          Hello {name}, {0}
        </BlurText>
      </h1>,
    );
    expect(screen.getByRole("heading")).toHaveAccessibleName("Hello Ana, 0");
    const read = root().firstElementChild;
    expect(read?.textContent).toBe("Hello Ana, 0");
    expect(read).toHaveClass("sr-only", "select-none");
    expect(copy()).toHaveAttribute("aria-hidden", "true");
  });

  it.each([
    "Light that  moves\nnow",
    "state-of-the-art",
    "10\u00a0km (really): é",
    "عالم Hello",
    "光が動く",
    "👩‍🚀 ok",
    "",
  ])("draws exactly %j", (text) => {
    render(<BlurText>{text}</BlurText>);
    expect(copy().textContent).toBe(text);
  });

  it("numbers its words, and gives a space the number of the word after it", () => {
    render(<BlurText>One two three</BlurText>);
    expect(all("word").map((el) => value("index", el))).toEqual(["0", "1", "2"]);
    expect(all("gap").map((el) => value("index", el))).toEqual(["1", "2"]);
  });

  it.each<[NonNullable<BlurTextProps["order"]>, string]>([
    ["start", "0 1 2 3 4 5"],
    ["center", "2 1 0 0 1 2"],
    ["end", "5 4 3 2 1 0"],
    ["edges", "0 1 2 2 1 0"],
    ["scattered", "3 1 5 2 0 4"],
  ])("brings the words into focus in the given order, on the server too: %s", (order, want) => {
    const text = <BlurText order={order}>a b c d e f</BlurText>;
    const container = document.createElement("div");
    container.innerHTML = renderToString(text);
    document.body.append(container);
    const places = () =>
      all("word")
        .map((el) => value("index", el))
        .join(" ");
    expect(places()).toBe(want);
    render(text, { container, hydrate: true });
    expect(places()).toBe(want);
  });

  it("is done after the last word of its order, wherever that stands", () => {
    render(<BlurText order="end">One two three</BlurText>);
    expect(all("gap").map((el) => value("index", el))).toEqual(["2", "1"]);
    end(all("word")[2]);
    expect(state()).toBeNull();
    end(all("word")[0]);
    expect(state()).toBe("done");
  });

  it("is done when the last word of its order has arrived before the text got shorter", () => {
    const { rerender } = render(<BlurText order="end">One two three</BlurText>);
    (all("word")[0] as HTMLElement).getAnimations = () => [];
    rerender(<BlurText order="end">One two</BlurText>);
    expect(state()).toBe("done");
  });

  it.each<[string, BlurTextProps, string]>([
    ["a hundred words from the middle", { children: "a ".repeat(100), order: "center" }, "0.0102s"],
    ["three words", { children: "One two three" }, "0.08s"],
    ["a hundred words", { children: "a ".repeat(100) }, "0.0051s"],
    ["a stagger of its own", { children: "a ".repeat(100), stagger: 0.2 }, "0.2s"],
    ["all at once", { children: "One two three", stagger: 0 }, "0s"],
    ["one word", { children: "Light" }, "0.08s"],
  ])(
    "starts the last word within half a second, and takes a given stagger as it is: %s",
    (_, props, expected) => {
      render(<BlurText {...props} />);
      expect(value("stagger")).toBe(expected);
    },
  );

  it.each([
    [-1, "0"],
    [9, "0.5"],
    [Number.NaN, "0.1"],
    [0.2, "0.2"],
    [undefined, "0.1"],
  ])("keeps softness between 0 and 0.5: %s", (softness, expected) => {
    render(<BlurText softness={softness}>Light</BlurText>);
    expect(value("softness")).toBe(expected);
  });

  it("makes 0s of a duration or a delay that is no time", () => {
    render(
      <BlurText duration={Number.NaN} delay={-1}>
        Light
      </BlurText>,
    );
    expect(value("duration")).toBe("0s");
    expect(value("delay")).toBe("0s");
  });

  it("leaves the words of right-to-left and joined scripts plain inline text", () => {
    const { rerender } = render(<BlurText>Light</BlurText>);
    expect(copy()).toHaveAttribute("dir", "ltr");
    expect(all("word")[0]).toHaveClass("inline-block");
    rerender(<BlurText>عالم</BlurText>);
    expect(copy()).not.toHaveAttribute("dir");
    expect(all("word")[0]).not.toHaveClass("inline-block");
  });

  it("takes the lights of the theme, and one colour for both", () => {
    const { rerender } = render(<BlurText>Light</BlurText>);
    expect(value("left")).toBe(coral);
    expect(value("right")).toBe(deepen(cobalt, 90));
    rerender(<BlurText colors={["red"]}>Light</BlurText>);
    expect(value("left")).toBe("red");
    expect(value("right")).toBe("red");
  });

  it("is held off screen, plays when it is seen, and is done after its last word", () => {
    render(<BlurText>a b</BlurText>);
    expect(state()).toBeNull();
    see(false);
    expect(state()).toBe("armed");
    see(true);
    expect(state()).toBe("playing");
    end(all("word")[0]);
    expect(state()).toBe("playing");
    end(all("word")[1]);
    expect(state()).toBe("done");
  });

  it("is done at once when it ended before hydration", () => {
    setAnimations([]);
    render(<BlurText>Light</BlurText>);
    expect(state()).toBe("done");
  });

  it("plays a text that arrives late, and shows another one at once", () => {
    setAnimations([]);
    const { rerender } = render(<BlurText>{""}</BlurText>);
    expect(state()).toBe("done");
    setAnimations([{ animationName: "any" }]);
    rerender(<BlurText>Light</BlurText>);
    expect(state()).toBeNull();
    end(all("word").at(-1));
    expect(state()).toBe("done");
    rerender(<BlurText>Another light</BlurText>);
    expect(state()).toBe("done");
  });

  it("keeps the words on their way when the text gets longer", () => {
    const { rerender } = render(<BlurText>One two</BlurText>);
    const [one, two] = all("word");
    rerender(<BlurText>One two three</BlurText>);
    expect(all("word")[0]).toBe(one);
    expect(all("word")[1]).toBe(two);
    end(two);
    expect(state()).toBeNull();
    end(all("word")[2]);
    expect(state()).toBe("done");
  });

  it("is done when a shorter text ends on a word that has arrived", () => {
    const { rerender } = render(<BlurText>One two three</BlurText>);
    expect(state()).toBeNull();
    setAnimations([]);
    rerender(<BlurText>One</BlurText>);
    expect(state()).toBe("done");
  });

  it("plays again with a new key", () => {
    const { rerender } = render(<BlurText key="1">Light</BlurText>);
    end(all("word")[0]);
    expect(state()).toBe("done");
    rerender(<BlurText key="2">Light</BlurText>);
    expect(state()).toBeNull();
  });

  it("is held again each time it leaves the screen with replay, and keeps the prop to itself", () => {
    render(<BlurText replay>Light</BlurText>);
    expect(root()).not.toHaveAttribute("replay");
    see(true);
    end(all("word")[0]);
    expect(state()).toBe("done");
    see(false);
    expect(state()).toBe("armed");
    see(true);
    expect(state()).toBe("playing");
  });

  it("stays held on another element, and plays there", () => {
    const { rerender } = render(<BlurText render={<h1 />}>Light</BlurText>);
    see(false);
    rerender(<BlurText render={<h2 />}>Light</BlurText>);
    expect(root().tagName).toBe("H2");
    expect(state()).toBe("armed");
    see(true);
    expect(state()).toBe("playing");
  });

  it("shows all of its text when the link that holds it takes keyboard focus", () => {
    render(
      <a href="#x">
        <BlurText>Light</BlurText>
      </a>,
    );
    const link = screen.getByRole("link");
    // jsdom's own :focus-visible is no guide.
    vi.spyOn(link, "matches").mockImplementation(
      (s) => s === ":focus-visible" || Element.prototype.matches.call(link, s),
    );
    see(false);
    expect(state()).toBe("armed");
    act(() => link.focus());
    expect(state()).toBe("done");
    see(false);
    expect(state()).toBe("done");
  });

  it("has no data-reveal on the server", () => {
    expect(renderToString(<BlurText>Light</BlurText>)).not.toMatch(/data-reveal="/);
  });
});
