import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations } from "../../../test/observers.js";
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

  it.each<[string, BlurTextProps, string]>([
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
});
