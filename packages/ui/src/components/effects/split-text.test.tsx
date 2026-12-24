import { render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations } from "../../../test/observers.js";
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

describe("SplitText", () => {
  // Something is running. Without it every reveal has ended when it mounts.
  beforeEach(() => setAnimations([{ animationName: "any" }]));

  it("is read once, as the plain text", () => {
    const name = "Ana";
    const { getByRole } = render(
      <h1>
        <SplitText>
          Hello {name}, {0}
        </SplitText>
      </h1>,
    );
    expect(getByRole("heading")).toHaveAccessibleName("Hello Ana, 0");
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
    [{ children: "Light" }, "0.03s"],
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
});
