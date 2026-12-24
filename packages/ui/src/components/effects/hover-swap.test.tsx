import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Button } from "../ui/button.js";
import { HoverSwap } from "./hover-swap.js";

testEffectContract({
  slug: "hover-swap",
  render: (props) => <HoverSwap {...props}>Start free</HoverSwap>,
});

const pieces = (container: Element) => [...container.querySelectorAll("[data-hover-swap-piece]")];
const texts = (container: Element) => pieces(container).map((piece) => piece.textContent);

describe("Hover Swap", () => {
  it("names the button by its first words only", () => {
    render(
      <Button>
        <HoverSwap to="Let's go">Start free</HoverSwap>
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Start free");
    expect(screen.getByText("Let's go")).toHaveAttribute("aria-hidden", "true");
  });

  it("has the same words once in the page, and once more in CSS", () => {
    const { container } = render(<HoverSwap>Start free</HoverSwap>);
    expect(
      container.querySelector("[data-glowyx-hover-swap] [data-hover-swap-clip]"),
    ).toHaveTextContent(/^Start free$/);
    expect(pieces(container)[0]).toHaveAttribute("data-text", "Start free");
  });

  it("rolls letter by letter, with one whole copy to read", () => {
    const { container } = render(
      <a href="/work">
        <HoverSwap by="letter">Our work</HoverSwap>
      </a>,
    );
    expect(texts(container)).toEqual([..."Ourwork"]);
    expect(screen.getByRole("link")).toHaveAccessibleName("Our work");
    const waits = pieces(container).map((piece) =>
      Number.parseFloat((piece as HTMLElement).style.getPropertyValue("--glowyx-hover-swap-wait")),
    );
    expect(waits.slice(0, 3)).toEqual([0, 0.015, 0.03]);
  });

  it("starts the last letter of a long line before a quarter of a second", () => {
    const { container } = render(<HoverSwap by="letter">{"long ".repeat(30)}</HoverSwap>);
    const last = pieces(container).at(-1) as HTMLElement;
    const wait = Number.parseFloat(last.style.getPropertyValue("--glowyx-hover-swap-wait"));
    expect(wait).toBeCloseTo(0.24, 2);
  });

  it.each([
    ["Arabic", "ابدأ الآن"],
    ["Thai", "เริ่มเลย"],
    ["Japanese", "はじめる"],
  ])("rolls %s whole, whatever `by` says", (_, words) => {
    const { container } = render(<HoverSwap by="letter">{words}</HoverSwap>);
    expect(texts(container)).toEqual([words]);
  });

  it("keeps an accent, an emoji and a joined script in one piece", () => {
    const { container } = render(<HoverSwap by="letter">{"né 👩‍🚀 हिन्दी"}</HoverSwap>);
    expect(texts(container)).toEqual(["n", "é", "👩‍🚀", "हिन्दी"]);
  });

  it.each([
    ["other words", { to: "Go" }],
    ["a way across", { direction: "start" as const }],
  ])("rolls whole with %s, whatever `by` says", (_, props) => {
    const { container } = render(
      <HoverSwap by="letter" {...props}>
        Start
      </HoverSwap>,
    );
    expect(texts(container)).toEqual(["Start"]);
  });

  it("repeats what isn't plain text, hidden", () => {
    const { container } = render(
      <HoverSwap>
        <b>Start</b> free
      </HoverSwap>,
    );
    const next = container.querySelector("[data-hover-swap-next]");
    expect(next).toHaveTextContent("Start free");
    expect(next).toHaveAttribute("aria-hidden", "true");
  });

  it("takes words that JSX has put together", () => {
    const { container } = render(<HoverSwap>Start in {3} days</HoverSwap>);
    expect(pieces(container)[0]).toHaveAttribute("data-text", "Start in 3 days");
  });

  it("brings an arrow instead of a second line", () => {
    const { container } = render(
      <Button>
        <HoverSwap arrow to="Go">
          Read more
        </HoverSwap>
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Read more");
    expect(container.querySelector("[data-hover-swap-arrow] svg")).not.toBeNull();
    expect(pieces(container)).toEqual([]);
  });

  it("draws nothing odd without words", () => {
    const { container } = render(<HoverSwap by="letter">{""}</HoverSwap>);
    expect(pieces(container)).toEqual([]);
  });

  it.each([
    [-1, "0s"],
    [Number.NaN, "0.3s"],
    [60, "5s"],
  ])("takes a duration of %s for %s", (duration, time) => {
    const { container } = render(<HoverSwap duration={duration}>Go</HoverSwap>);
    const root = container.querySelector<HTMLElement>("[data-glowyx-hover-swap]");
    expect(root?.style.getPropertyValue("--glowyx-hover-swap-time")).toBe(time);
  });
});
