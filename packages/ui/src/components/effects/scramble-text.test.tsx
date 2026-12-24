import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { cobalt, coral, deepen } from "../../lib/glow.js";
import { ScrambleText } from "./scramble-text.js";

testEffectContract({
  slug: "scramble-text",
  render: (props) => <ScrambleText {...props}>Hi, il</ScrambleText>,
});

const root = () =>
  document.querySelector<HTMLElement>("[data-glowyx-scramble-text]") as HTMLElement;
/** The copy people see. */
const visible = () => root().querySelector<HTMLElement>("[aria-hidden]") as HTMLElement;
/** One of its custom properties, on the root or on a piece. */
const read = (el: HTMLElement, name: string) =>
  el.style.getPropertyValue(`--glowyx-scramble-text-${name}`);
const cells = () => [...root().querySelectorAll<HTMLElement>("[data-scramble-text-cell]")];
/** The visible copy, with "|" wherever a line may break besides the spaces. */
const breaks = () =>
  [...visible().childNodes]
    .map((node) => (node.nodeName === "WBR" ? "|" : node.textContent))
    .join("");
const starts = () => cells().map((cell) => read(cell, "at"));
/** The still mark, then the three of the noise. */
const marks = (cell: HTMLElement) => [
  cell.dataset.still ?? "",
  ...(cell.querySelector<HTMLElement>("[data-scramble-text-noise]")?.dataset.noise ?? "").split(
    "\n",
  ),
];
const onScreen = (is: boolean) => act(() => triggerIntersection(root(), is));
/** Ends one letter's animation, as the browser says it. */
const end = (cell: HTMLElement | undefined, animationName = "glowyx-scramble-text-ink") =>
  fireEvent.animationEnd(cell as HTMLElement, { animationName });
/** The place of the letter that starts last. */
const last = () => {
  const at = starts().map(Number.parseFloat);
  return cells()[at.indexOf(Math.max(...at))];
};

// Without a running animation, a reveal is done as soon as it is mounted.
beforeEach(() => setAnimations([{ animationName: "any" }]));

describe("ScrambleText", () => {
  it("is exactly its text, twice: once to read and once to see", () => {
    render(
      <ScrambleText>
        {"Hello "}
        {42}
      </ScrambleText>,
    );
    expect(root().querySelector(".sr-only")?.textContent).toBe("Hello 42");
    expect(visible().textContent).toBe("Hello 42");
  });

  it("names its heading once", () => {
    render(
      <h1>
        <ScrambleText>Hi, il</ScrambleText>
      </h1>,
    );
    expect(screen.getByRole("heading", { name: "Hi, il" })).toBeInTheDocument();
  });

  it("gives every letter its own start", () => {
    const { rerender } = render(<ScrambleText>Hi, il</ScrambleText>);
    expect(starts()).toEqual(["0.153s", "0.193s", "0.217s", "0.223s", "0.284s"]);
    rerender(<ScrambleText delay={1}>Hi, il</ScrambleText>);
    expect(starts()).toEqual(["1.153s", "1.193s", "1.217s", "1.223s", "1.284s"]);
  });

  it("draws one still mark and exactly three more", () => {
    render(<ScrambleText>Hi, il</ScrambleText>);
    expect(cells().map((cell) => cell.textContent)).toEqual(["H", "i", ",", "i", "l"]);
    const drawn = cells().map(marks);
    expect(drawn[0]).toEqual(["+", "×", "−", "+"]);
    for (const four of drawn) expect(four).toHaveLength(4);
    for (const four of drawn.slice(1)) expect(four.join("")).toMatch(/^[·:]{4}$/);
  });

  it.each([
    [undefined, /^[+×−]$/],
    ["01", /^[01]$/],
    ["0011", /^[01]$/],
  ])("lets no mark follow itself, with %s for characters", (characters, sign) => {
    render(<ScrambleText characters={characters}>{"m".repeat(40)}</ScrambleText>);
    expect(cells()).toHaveLength(40);
    for (const four of cells().map(marks)) {
      four.forEach((mark, i) => {
        expect(mark).toMatch(sign);
        expect(mark).not.toBe(four[i - 1]);
      });
    }
  });

  it("falls back to its own signs", () => {
    render(<ScrambleText characters="">Hi, il</ScrambleText>);
    expect(marks(cells()[0] as HTMLElement)).toEqual(["+", "×", "−", "+"]);
    expect(renderToString(<ScrambleText characters="">Hi, il</ScrambleText>)).toBe(
      renderToString(<ScrambleText>Hi, il</ScrambleText>),
    );
  });

  it("stays under three seconds in a long text", () => {
    const { rerender } = render(<ScrambleText>{"m".repeat(109)}</ScrambleText>);
    expect(read(root(), "stagger")).toBe("0.022s");
    rerender(<ScrambleText>{"m".repeat(110)}</ScrambleText>);
    expect(read(root(), "stagger")).toBe("0.0218s");
    rerender(<ScrambleText>{"m".repeat(200)}</ScrambleText>);
    expect(read(root(), "stagger")).toBe("0.012s");
    expect(starts()).toHaveLength(200);
    expect(Math.max(...starts().map(Number.parseFloat))).toBeLessThanOrEqual(2.61);
  });

  it("starts all letters within their jitter at stagger 0", () => {
    const together = ["0.153s", "0.171s", "0.173s", "0.157s"];
    const { rerender } = render(<ScrambleText stagger={0}>abcd</ScrambleText>);
    expect(starts()).toEqual(together);
    rerender(
      <ScrambleText stagger={Number.NaN} delay={-1} duration={Number.NaN}>
        abcd
      </ScrambleText>,
    );
    expect(starts()).toEqual(together);
    expect(read(root(), "duration")).toBe("0s");
  });

  it("is done when the letter that starts last has cooled", () => {
    render(<ScrambleText stagger={0}>abcd</ScrambleText>);
    end(cells()[3]);
    expect(root()).not.toHaveAttribute("data-reveal");
    end(cells()[2], "glowyx-scramble-text-lit");
    expect(root()).not.toHaveAttribute("data-reveal");
    end(cells()[2]);
    expect(root()).toHaveAttribute("data-reveal", "done");
  });

  it("keeps words that join in one piece", () => {
    render(<ScrambleText>وصلنا 12,480.50</ScrambleText>);
    expect(cells().map((cell) => cell.textContent)).toEqual(["وصلنا", "12,480.50"]);
    expect(cells().map((cell) => marks(cell).map((row) => row.length))).toEqual([
      [3, 3, 3, 3],
      [5, 5, 5, 5],
    ]);
  });

  it.each([
    ["Hi, il", "ltr"],
    ["وصلنا 12,480.50", "rtl"],
  ])("reads a text of one direction in its own order on any page: %s", (text, dir) => {
    render(<ScrambleText>{text}</ScrambleText>);
    expect(visible()).toHaveAttribute("dir", dir);
  });

  it("leaves a text of both directions in the page's order, and has its marks behind the words", () => {
    render(<ScrambleText>Glowyx מגיע עכשיו</ScrambleText>);
    expect(visible()).not.toHaveAttribute("dir");
    expect(cells()).toHaveLength(0);
    const runs = [...root().querySelectorAll("[data-scramble-text-run]")];
    expect(runs.map((run) => run.innerHTML)).toEqual(["Glowyx", "מגיע", "עכשיו"]);
  });

  it("marks a break after a hyphen that WebKit misses, and no other", () => {
    render(<ScrambleText>да-нет α-β Kraków-Łódź Hà-ấm state-of e‐mail a—я か-か -я</ScrambleText>);
    const marked = [...visible().querySelectorAll("wbr[data-scramble-text-hyphen]")];
    expect(marked.map((wbr) => wbr.nextSibling?.textContent)).toEqual(["н", "β", "Ł", "ấ", "m"]);
  });

  it.each([
    ["Japanese", "はっきり「届く」。ア", "はっ|き|り|「届|く」。|ア"],
    ["Chinese and Latin", "用React写（A）", "用|React|写|（A）"],
    ["Korean", "신호가 도착", "신|호|가 도|착"],
    ["a letter with its mark apart", "か\u3099か", "か\u3099|か"],
    ["an address", "https://a.com/b?c=1/2", "https://|a.com/|b?|c=1/2"],
    ["a hyphen", "state-of -5", "state-|of -5"],
    ["a plain line", "Hi, (il) “no”: 12,480.50!", "Hi, (il) “no”: 12,480.50!"],
  ])("says where a line may break, in %s", (_, text, broken) => {
    render(<ScrambleText>{text}</ScrambleText>);
    expect(breaks()).toBe(broken);
    expect(visible().textContent).toBe(text);
  });

  it.each([
    ["Thai", "สัญญาณที่ชัดเจน"],
    ["Japanese with an emoji", "信号が届く✨"],
  ])("lays no strip of marks over a run that may wrap: %s", (_, text) => {
    render(<ScrambleText>{text}</ScrambleText>);
    const runs = [...root().querySelectorAll<HTMLElement>("[data-scramble-text-run]")];
    expect(runs.map((run) => run.innerHTML)).toEqual([text.split(" ")[0]]);
    expect(read(runs[0] as HTMLElement, "at")).toBe("0.153s");
    expect(visible().textContent).toBe(text);
  });

  it("is done when a run has cooled", () => {
    render(<ScrambleText>สัญญาณที่ชัดเจน</ScrambleText>);
    const run = root().querySelector<HTMLElement>("[data-scramble-text-run]") as HTMLElement;
    end(run, "glowyx-scramble-text-run");
    expect(root()).not.toHaveAttribute("data-reveal");
    end(run);
    expect(root()).toHaveAttribute("data-reveal", "done");
  });

  it("draws one mark for a letter, though its accent stands apart", () => {
    render(<ScrambleText>{"e\u0301か\u3099"}</ScrambleText>);
    expect(cells().map((cell) => marks(cell).map((row) => row.length))).toEqual([
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ]);
  });

  it("leaves every kind of space empty", () => {
    render(<ScrambleText>{"10\u00a0km\nup"}</ScrambleText>);
    expect(cells().map((cell) => cell.textContent)).toEqual(["1", "0", "k", "m", "u", "p"]);
    expect(visible().textContent).toBe("10\u00a0km\nup");
  });

  it("has the pace and the colours that the docs name", () => {
    render(<ScrambleText>Hi</ScrambleText>);
    expect(read(root(), "duration")).toBe("0.18s");
    expect(read(root(), "front")).toBe(coral);
    expect(read(root(), "light")).toBe(deepen(cobalt, 90));
  });

  it("takes any number of colours", () => {
    render(<ScrambleText colors={["red"]}>Hi</ScrambleText>);
    expect(read(root(), "front")).toBe("red");
    expect(read(root(), "light")).toBe("red");
  });

  it("scrambles new text, and leaves the same text alone", () => {
    const { rerender } = render(<ScrambleText>Building</ScrambleText>);
    end(last());
    expect(root()).toHaveAttribute("data-reveal", "done");
    const before = cells();
    rerender(<ScrambleText>Building</ScrambleText>);
    expect(root()).toHaveAttribute("data-reveal", "done");
    cells().forEach((cell, i) => {
      expect(cell).toBe(before[i]);
    });
    rerender(<ScrambleText>Deployed</ScrambleText>);
    expect(root()).not.toHaveAttribute("data-reveal");
    expect(cells()).toHaveLength(8);
    for (const cell of cells()) expect(before).not.toContain(cell);
  });

  it("plays once, and stays done when it leaves", () => {
    render(<ScrambleText>Hi, il</ScrambleText>);
    onScreen(true);
    end(last());
    onScreen(false);
    expect(root()).toHaveAttribute("data-reveal", "done");
  });

  it("plays again when it comes back, if replay is set", () => {
    render(<ScrambleText replay>Hi, il</ScrambleText>);
    onScreen(true);
    end(last());
    expect(root()).toHaveAttribute("data-reveal", "done");
    onScreen(false);
    expect(root()).toHaveAttribute("data-reveal", "armed");
    onScreen(true);
    expect(root()).toHaveAttribute("data-reveal", "playing");
  });

  it("is an empty root without text", () => {
    render(<ScrambleText />);
    expect(cells()).toHaveLength(0);
    expect(root().querySelector(".sr-only")?.textContent).toBe("");
  });
});
