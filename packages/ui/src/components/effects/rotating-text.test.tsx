import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { triggerIntersection } from "../../../test/observers.js";
import { RotatingText } from "./rotating-text.js";

testEffectContract({
  slug: "rotating-text",
  render: (props) => <RotatingText words={["ab", "cd", "ef"]} {...props} />,
  continuous: true,
});

const root = () =>
  document.querySelector<HTMLElement>("[data-glowyx-rotating-text]") as HTMLElement;
/** One of its custom properties. */
const read = (name: string) => root().style.getPropertyValue(`--glowyx-rotating-text-${name}`);
const find = (selector: string) => root().querySelector<HTMLElement>(selector);
const pair = () => find("[data-rotating-text-pair]") as HTMLElement;
/** The words on screen, the old one first: "ab", or "ab > cd" while they change. */
const words = () =>
  [...pair().querySelectorAll("[data-rotating-text-ink]")]
    .map((ink) => ink.textContent)
    .join(" > ");
/** The clock comes to its end. */
const tick = () => fireEvent.animationEnd(pair());
const total = () => read("total");
const spoken = () => find(".sr-only")?.textContent;

const palette = ["#a00", "#00a"] as const;

/** Checked by tsc, never rendered. */
export function TypeChecks() {
  return <RotatingText words={["fast", "yours"] as const} colors={palette} />;
}

describe("RotatingText", () => {
  it("says all its words once", () => {
    const { rerender } = render(
      <h1>
        Built for <RotatingText words={["ab", "cd", "ef"]} />
      </h1>,
    );
    expect(spoken()).toBe("ab, cd, ef");
    expect(screen.getByRole("heading")).toHaveAccessibleName("Built for ab, cd, ef");
    rerender(
      <h1>
        Built for <RotatingText words={["ab", "cd", "ef"]} label="Names" />
      </h1>,
    );
    expect(spoken()).toBe("Names");
  });

  it("shows one word after the other, round and round", () => {
    render(<RotatingText words={["ab", "cd", "ef"]} />);
    expect(words()).toBe("ab");
    fireEvent.animationEnd(find("[data-rotating-text-ink]") as HTMLElement);
    expect(words()).toBe("ab");
    for (const shown of ["ab > cd", "cd > ef", "ef > ab"]) {
      tick();
      expect(words()).toBe(shown);
    }
  });

  it("stays as long as it was told, not counting the change", () => {
    const { unmount } = render(<RotatingText words={["ab", "cd"]} />);
    expect(total()).toBe("2s");
    tick();
    expect(total()).toBe("2.56s");
    unmount();
    for (const interval of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      const { unmount } = render(<RotatingText words={["ab", "cd"]} interval={interval} />);
      expect(total(), String(interval)).toBe("0.001s");
      tick();
      expect(total(), String(interval)).toBe("0.56s");
      unmount();
    }
  });

  it("stops on its last word without a loop", () => {
    render(<RotatingText words={["ab", "cd"]} loop={false} />);
    expect(find("[data-rotating-text-final]")).toHaveTextContent(/^cd$/);
    tick();
    expect(words()).toBe("ab > cd");
    expect(total()).toBe("1.1s");
    expect(pair()).not.toHaveAttribute("data-ended");
    tick();
    expect(words()).toBe("cd");
    expect(pair()).toHaveAttribute("data-ended");
    expect(find("[data-state]")).toBeNull();
    expect(find("[data-rotating-text-beam]")).toBeNull();
  });

  it("goes on when loop is turned on after that", () => {
    const { rerender } = render(<RotatingText words={["ab", "cd"]} loop={false} />);
    tick();
    tick();
    rerender(<RotatingText words={["ab", "cd"]} />);
    expect(pair()).not.toHaveAttribute("data-ended");
    expect(total()).toBe("2s");
    tick();
    expect(words()).toBe("cd > ab");
  });

  it("has no last word set aside while it goes round", () => {
    render(<RotatingText words={["ab", "cd"]} />);
    expect(find("[data-rotating-text-final]")).toBeNull();
  });

  it("stands still with one word or none", () => {
    const { rerender } = render(<RotatingText words={["ab"]} />);
    expect(pair()).toHaveAttribute("data-ended");
    expect(find("[data-state]")).toBeNull();
    expect(words()).toBe("ab");
    rerender(<RotatingText words={[]} />);
    expect(pair()).toHaveAttribute("data-ended");
    expect(spoken()).toBe("");
  });

  it("starts new words at the first", () => {
    const { rerender } = render(<RotatingText words={["ab", "cd"]} />);
    tick();
    rerender(<RotatingText words={["xy", "z"]} />);
    expect(words()).toBe("xy");
    expect(total()).toBe("2s");
  });

  it("goes on with the same words in a new array", () => {
    const { rerender } = render(<RotatingText words={["ab", "cd"]} />);
    tick();
    const shown = pair();
    rerender(<RotatingText words={["ab", "cd"]} />);
    expect(pair()).toBe(shown);
  });

  it("changes from an empty word too", () => {
    render(<RotatingText words={["", "cd"]} />);
    tick();
    expect(find("[data-state=out]")).toBeInTheDocument();
    expect(words()).toBe(" > cd");
  });

  it("takes any number of colours", () => {
    render(<RotatingText words={["ab"]} colors={["red"]} />);
    expect(read("front")).toBe("red");
    expect(read("light")).toBe("red");
  });

  it("lets nobody select a word that leaves", () => {
    render(<RotatingText words={["ab", "cd"]} />);
    tick();
    expect(find("[data-state=out]")).toHaveClass("select-none");
    expect(find("[data-state=in]")).not.toHaveClass("select-none");
    const sizers = [...root().querySelectorAll("[data-rotating-text-size]")];
    expect(sizers).toHaveLength(4);
    for (const sizer of sizers) expect(sizer).toHaveClass("select-none");
  });

  it("keeps a link's underline under the word", () => {
    render(<RotatingText words={["ab", "cd"]} />);
    tick();
    let piece = find("[data-state=in] [data-rotating-text-hold]");
    const chain: (HTMLElement | null)[] = [];
    while (piece && piece !== root()) {
      chain.push(piece);
      piece = piece.parentElement;
    }
    expect(chain).toHaveLength(5);
    for (const link of [...chain, root()]) expect(link).toHaveClass("[text-decoration:inherit]");
  });

  it("tells a pause that was asked for from being out of sight", () => {
    const { rerender } = render(<RotatingText words={["ab", "cd"]} />);
    act(() => triggerIntersection(root(), true));
    tick();
    const shown = pair();
    rerender(<RotatingText words={["ab", "cd"]} paused />);
    expect(root()).toHaveAttribute("data-paused", "asked");
    // The change goes on in the same elements, to its end.
    expect(pair()).toBe(shown);
  });
});
