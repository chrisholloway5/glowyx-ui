import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { cobalt, coral, deepen } from "../../lib/glow.js";
import { SplitText } from "./split-text.js";

testEffectContract({
  slug: "split-text",
  render: (props) => <SplitText {...props}>Light that moves</SplitText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-split-text]") as HTMLElement;
const copy = () => root().querySelector("[data-split-text-copy]") as HTMLElement;
const all = (piece: string) => [
  ...root().querySelectorAll<HTMLElement>(`[data-split-text-${piece}]`),
];
const value = (name: string, el = root()) =>
  el.style.getPropertyValue(`--glowyx-split-text-${name}`);
const state = () => root().getAttribute("data-reveal");
const see = (on: boolean) => act(() => triggerIntersection(root(), on));
const end = (el: Element | undefined) =>
  fireEvent.animationEnd(el as Element, { animationName: "glowyx-split-text-cool" });

describe("SplitText", () => {
  // Something is running. Without it every reveal has ended when it mounts.
  beforeEach(() => setAnimations([{ animationName: "any" }]));

  it("is read once, as the plain text", () => {
    const name = "Ana";
    render(
      <h1>
        <SplitText>
          Hello {name}, {0}
        </SplitText>
      </h1>,
    );
    expect(screen.getByRole("heading")).toHaveAccessibleName("Hello Ana, 0");
    const [read] = root().children;
    expect(read).toHaveTextContent("Hello Ana, 0");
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
    render(<SplitText>{text}</SplitText>);
    expect(copy().textContent).toBe(text);
  });

  it("numbers the letters, and gives a word and the space before it the number of its first letter", () => {
    render(<SplitText>Hi you</SplitText>);
    const numbers = (piece: string) => all(piece).map((el) => [el.textContent, value("index", el)]);
    expect(numbers("letter")).toEqual([
      ["H", "0"],
      ["i", "1"],
      ["y", "2"],
      ["o", "3"],
      ["u", "4"],
    ]);
    expect(numbers("word")).toEqual([
      ["Hi", "0"],
      ["you", "2"],
    ]);
    expect(numbers("gap")).toEqual([[" ", "2"]]);
  });

  it("lights whole words when it goes by word", () => {
    render(<SplitText by="word">Hi you</SplitText>);
    expect(all("letter").map((el) => [el.textContent, value("index", el)])).toEqual([
      ["Hi", "0"],
      ["you", "1"],
    ]);
  });

  it.each([
    [{ order: "start" }, "0 1 2 3 4 5"],
    [{ order: "center" }, "2 1 0 0 1 2"],
    [{ order: "end" }, "5 4 3 2 1 0"],
    [{ order: "edges" }, "0 1 2 2 1 0"],
    [{ order: "scattered" }, "3 1 5 2 0 4"],
    [{ order: "center", by: "word", children: "one two three" }, "1 0 1"],
  ] as [ComponentProps<typeof SplitText>, string][])(
    "lights the letters or words in the given order, on the server too: %j",
    (props, want) => {
      const text = <SplitText {...props}>{props.children ?? "Bright"}</SplitText>;
      const container = document.createElement("div");
      container.innerHTML = renderToString(text);
      document.body.append(container);
      const places = () =>
        all("letter")
          .map((el) => value("index", el))
          .join(" ");
      expect(places()).toBe(want);
      render(text, { container, hydrate: true });
      expect(places()).toBe(want);
    },
  );

  it("raises a word with the first of its letters, and shows a space with the later neighbour", () => {
    render(<SplitText order="end">Hi you</SplitText>);
    const numbers = (piece: string) => all(piece).map((el) => value("index", el));
    expect(numbers("letter")).toEqual(["4", "3", "2", "1", "0"]);
    expect(numbers("word")).toEqual(["3", "0"]);
    expect(numbers("gap")).toEqual(["3"]);
  });

  it("is done after the last letter of its order, wherever that stands", () => {
    render(<SplitText order="center">Light</SplitText>);
    end(all("letter")[2]);
    expect(state()).toBeNull();
    end(all("letter")[0]);
    expect(state()).toBe("done");
  });

  it("is done when the last letter of its order has arrived before the text got shorter", () => {
    const { rerender } = render(<SplitText order="end">Light that moves</SplitText>);
    (all("letter")[0] as HTMLElement).getAnimations = () => [];
    rerender(<SplitText order="end">Light</SplitText>);
    expect(state()).toBe("done");
  });

  it.each([
    [{ children: "Light" }, "0.03s"],
    [{ children: "a".repeat(100), order: "center" }, "0.0102s"],
    [{ children: "a".repeat(100), order: "scattered" }, "0.0051s"],
    [{ children: "a".repeat(100) }, "0.0051s"],
    [{ children: "one two three", by: "word" }, "0.08s"],
    [{ children: "a ".repeat(100), by: "word" }, "0.0051s"],
    [{ children: "a" }, "0.03s"],
    [{ children: "a".repeat(100), stagger: 0.2 }, "0.2s"],
    [{ children: "Light", stagger: 0 }, "0s"],
  ] as [ComponentProps<typeof SplitText>, string][])(
    "starts the last piece within half a second, and takes a given stagger as it is: %#",
    (props, want) => {
      render(<SplitText {...props} />);
      expect(value("stagger")).toBe(want);
    },
  );

  it("takes 0.8 seconds for a letter and waits for nothing, unless it is told to", () => {
    const { rerender } = render(<SplitText>Light</SplitText>);
    expect([value("duration"), value("delay")]).toEqual(["0.8s", "0s"]);
    rerender(
      <SplitText duration={1.5} delay={0.35}>
        Light
      </SplitText>,
    );
    expect([value("duration"), value("delay")]).toEqual(["1.5s", "0.35s"]);
  });

  it("makes 0s of a duration or a delay that is no time", () => {
    render(
      <SplitText duration={Number.NaN} delay={-1}>
        Light
      </SplitText>,
    );
    expect([value("duration"), value("delay")]).toEqual(["0s", "0s"]);
  });

  it("leaves the words of right-to-left and joined scripts plain inline text", () => {
    const { rerender } = render(<SplitText>Light</SplitText>);
    expect(copy()).toHaveAttribute("dir", "ltr");
    expect(all("word")[0]).toHaveClass("inline-block");
    rerender(<SplitText>عالم</SplitText>);
    expect(copy()).not.toHaveAttribute("dir");
    expect(all("word")[0]).not.toHaveClass("inline-block");
  });

  it("takes the lights of the theme, and one colour for both", () => {
    const { rerender } = render(<SplitText>Light</SplitText>);
    expect([value("edge"), value("body")]).toEqual([coral, deepen(cobalt, 90)]);
    rerender(<SplitText colors={["red"]}>Light</SplitText>);
    expect([value("edge"), value("body")]).toEqual(["red", "red"]);
  });

  it("is held off screen, plays when it is seen, and is done after its last letter", () => {
    render(<SplitText>Light</SplitText>);
    expect(state()).toBeNull();
    see(false);
    expect(state()).toBe("armed");
    see(true);
    expect(state()).toBe("playing");
    end(all("letter")[0]);
    expect(state()).toBe("playing");
    end(all("letter").at(-1));
    expect(state()).toBe("done");
    see(false);
    expect(state()).toBe("done");
  });

  it("is held again each time it leaves the screen with replay", () => {
    render(<SplitText replay>Light</SplitText>);
    see(true);
    end(all("letter").at(-1));
    expect(state()).toBe("done");
    see(false);
    expect(state()).toBe("armed");
  });

  it("is done at once when it ended before hydration", () => {
    setAnimations([]);
    render(<SplitText>Light</SplitText>);
    expect(state()).toBe("done");
  });

  it("plays a text that arrives late, and shows another one at once", () => {
    setAnimations([]);
    const { rerender } = render(<SplitText>{""}</SplitText>);
    expect(state()).toBe("done");
    expect(
      [...root().children].filter((el) => el.localName !== "style").map((el) => el.textContent),
    ).toEqual(["", ""]);
    setAnimations([{ animationName: "any" }]);
    rerender(<SplitText>Light</SplitText>);
    expect(state()).toBeNull();
    end(all("letter").at(-1));
    expect(state()).toBe("done");
    rerender(<SplitText>Another light</SplitText>);
    expect(state()).toBe("done");
  });

  it("keeps the letters on their way when the text gets longer", () => {
    const { rerender } = render(<SplitText>Light</SplitText>);
    const before = all("letter");
    rerender(<SplitText>Lights on</SplitText>);
    expect(before.every((el, i) => el === all("letter")[i])).toBe(true);
    end(before[4]);
    expect(state()).toBeNull();
    end(all("letter").at(-1));
    expect(state()).toBe("done");
  });

  it("is done when a shorter text ends on a letter that has arrived", () => {
    const { rerender } = render(<SplitText>Light that moves</SplitText>);
    setAnimations([]);
    rerender(<SplitText>Light</SplitText>);
    expect(state()).toBe("done");
  });

  it("plays again with a new key", () => {
    const { rerender } = render(<SplitText key="1">Light</SplitText>);
    end(all("letter").at(-1));
    expect(state()).toBe("done");
    rerender(<SplitText key="2">Light</SplitText>);
    expect(state()).toBeNull();
  });

  it("stays held on another element, and plays there", () => {
    const { rerender } = render(<SplitText render={<h1 />}>Light</SplitText>);
    see(false);
    rerender(<SplitText render={<h2 />}>Light</SplitText>);
    expect(root().tagName).toBe("H2");
    expect(state()).toBe("armed");
    see(true);
    expect(state()).toBe("playing");
  });

  it("shows all of its text when the link that holds it takes keyboard focus", () => {
    render(
      <a href="#x">
        <SplitText>Light</SplitText>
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

  it("keeps its own marks and pieces, whatever is passed to it", () => {
    const theirs = { "data-reveal": "done", "data-glowyx-split-text": "theirs" };
    render(<SplitText {...theirs}>Light</SplitText>);
    expect(root()).toHaveAttribute("data-glowyx-split-text", "");
    expect(state()).toBeNull();
    see(false);
    expect(state()).toBe("armed");
    expect(copy()).toHaveTextContent("Light");
  });

  it("has no data-reveal on the server", () => {
    expect(renderToString(<SplitText>Light</SplitText>)).not.toMatch(/data-reveal="/);
  });
});
