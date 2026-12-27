import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  type GoodsShelfProps,
  type GoodsShelfSize,
  GoodsShelfTag,
} from "./goods-shelf.js";

const things: Record<string, GoodsShelfSize | null> = {
  Lamp: { width: 40, height: 50 },
  Bottle: { width: 10, height: 25 },
};

const shelf = (goods: typeof things, props: Partial<GoodsShelfProps> = {}) => (
  <GoodsShelf sizes={Object.values(goods)} aria-label="For the table" {...props}>
    {Object.entries(goods).map(([name, size]) => (
      <GoodsShelfItem key={name}>
        <GoodsShelfGood size={size} data-testid={name}>
          <img src="/thing.webp" alt="" />
        </GoodsShelfGood>
        <GoodsShelfTag>
          <GoodsShelfName href={`#${name}`}>{name}</GoodsShelfName>
          <span>€24.00</span>
        </GoodsShelfTag>
      </GoodsShelfItem>
    ))}
  </GoodsShelf>
);

/** How high and how wide a thing is drawn, in the measure of the sizes. */
const drawn = (name: string) => {
  const thing = screen
    .getByTestId(name)
    .querySelector<HTMLElement>("[data-slot=goods-shelf-thing]");
  const number = (text = "") => Number.parseFloat(text.replace("calc(", ""));
  return [number(thing?.style.width), number(thing?.style.height)];
};
const list = () => screen.getByRole("list", { name: "For the table" });

describe("GoodsShelf", () => {
  it("draws all to one scale, with the tallest as the measure", () => {
    render(shelf(things));
    expect(list()).toHaveAttribute("data-scale", "true");
    expect(list().style.getPropertyValue("--goods-shelf-tallest")).toBe("50");
    expect(list().style.getPropertyValue("--goods-shelf-widest")).toBe("40");
    expect(drawn("Lamp")).toEqual([40, 50]);
    expect(drawn("Bottle")).toEqual([10, 25]);
  });

  it("eases the scale beside something much higher, and keeps the order and each one's shape", () => {
    const goods = {
      Bicycle: { width: 150, height: 104 },
      Lamp: { width: 40, height: 50 },
      Mug: { width: 10, height: 10 },
      Cup: { width: 6, height: 6 },
    };
    render(shelf(goods));
    expect(list()).toHaveAttribute("data-scale", "eased");
    const heights = Object.keys(goods).map((name) => drawn(name)[1] as number);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(new Set(heights).size).toBe(4);
    expect(heights[3]).toBeCloseTo(104 * 0.22, 1);
    const [width = 0, height = 1] = drawn("Lamp");
    expect(width / height).toBeCloseTo(40 / 50, 2);
  });

  it("gives one that nobody has measured a middling size, and doesn't fall over sizes of 0", () => {
    render(shelf({ ...things, Vase: null, Box: { width: 0, height: 0 } }));
    expect(drawn("Vase")).toEqual([30, 30]);
    expect(drawn("Box")).toEqual([30, 30]);
    expect(list().outerHTML).not.toMatch(/NaN|Infinity/);
  });

  it("holds with nothing on it, and with one thing without a size", () => {
    const { container, rerender } = render(shelf({}));
    expect(within(list()).queryAllByRole("listitem")).toHaveLength(0);
    rerender(shelf({ Vase: null }));
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it("has a heading with one link for each thing, or the name alone", () => {
    const { rerender } = render(shelf(things));
    expect(screen.getByRole("heading", { level: 3, name: "Lamp" })).toBeVisible();
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Lamp", "Bottle"]);
    rerender(
      <GoodsShelf sizes={[]}>
        <GoodsShelfItem>
          <GoodsShelfTag>
            <GoodsShelfName headingLevel={4}>Sold last week</GoodsShelfName>
          </GoodsShelfTag>
        </GoodsShelfItem>
      </GoodsShelf>,
    );
    expect(screen.getByRole("heading", { level: 4, name: "Sold last week" })).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("hides the boards and the pins from screen readers", () => {
    const { container } = render(shelf(things));
    for (const slot of ["goods-shelf-board", "goods-shelf-pin"]) {
      const parts = container.querySelectorAll(`[data-slot=${slot}]`);
      expect(parts).toHaveLength(2);
      for (const part of parts) expect(part).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("steps back what is sold out, and not its tag", () => {
    render(
      <GoodsShelf sizes={[]}>
        <GoodsShelfItem>
          <GoodsShelfGood dimmed data-testid="good" />
          <GoodsShelfTag data-testid="tag">Sold out</GoodsShelfTag>
        </GoodsShelfItem>
      </GoodsShelf>,
    );
    expect(screen.getByTestId("good")).toHaveAttribute("data-dimmed", "true");
    expect(screen.getByTestId("tag").className).not.toMatch(/opacity/);
  });

  it("merges className last, keeps the caller's style and forwards the refs", () => {
    const refs = Array.from({ length: 5 }, () => createRef<never>());
    const [root, item, good, tag, name] = refs;
    render(
      <GoodsShelf ref={root} sizes={[]} className="gap-y-1" style={{ color: "red" }}>
        <GoodsShelfItem ref={item} className="p-1">
          <GoodsShelfGood ref={good} style={{ color: "blue" }} />
          <GoodsShelfTag ref={tag} className="px-1">
            <GoodsShelfName ref={name} href="#a">
              A
            </GoodsShelfName>
          </GoodsShelfTag>
        </GoodsShelfItem>
      </GoodsShelf>,
    );
    const element = (ref: typeof root) => ref?.current as unknown as HTMLElement;
    expect(element(root)).toHaveClass("gap-y-1");
    expect(element(root).style.color).toBe("red");
    expect(element(item)).toHaveClass("p-1");
    expect(element(good).style.color).toBe("blue");
    expect(element(tag)).toHaveClass("px-1");
    expect(element(tag)).not.toHaveClass("px-3");
    expect(element(name).tagName).toBe("A");
  });

  it("is the same from a server, and has no axe violations", async () => {
    expect(renderToString(shelf(things))).toContain('data-scale="true"');
    render(shelf(things));
    await expectNoA11yViolations(document.body);
  });
});
