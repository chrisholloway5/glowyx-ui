import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import { FreeShippingMeter, type FreeShippingMeterProps } from "./free-shipping-meter.js";

const Meter = (props: FreeShippingMeterProps) => (
  <FreeShippingMeter currency="EUR" locale="en-IE" goal={50} {...props} />
);
const goals = [
  { at: 80, label: "a free gift" },
  { at: 50, label: "free delivery" },
];
const sentence = () =>
  document.querySelector("[data-slot=free-shipping-meter-message]")?.textContent ?? null;
const bar = () => document.querySelector("[data-slot=meter]");
const announced = () => {
  act(() => vi.advanceTimersByTime(1000));
  return document.querySelector("[data-slot=announcer]")?.textContent;
};

/** jsdom has no animations: this counts how often the light would run. */
function watchLight() {
  const animate = vi.fn();
  const original = Element.prototype.animate;
  Element.prototype.animate = animate;
  onTestFinished(() => {
    Element.prototype.animate = original;
  });
  return animate;
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("the sentence", () => {
  it("works out what is missing in cents", () => {
    const { rerender } = render(<Meter value={41.6} />);
    expect(sentence()).toBe("€8.40 to free delivery");
    rerender(<Meter value="49.99" />);
    expect(sentence()).toBe("€0.01 to free delivery");
    rerender(<Meter value={0.1 + 0.2} goal={0.4} />);
    expect(sentence()).toBe("€0.10 to free delivery");
    rerender(<Meter value={49.996} />);
    expect(sentence()).toBe("You get free delivery");
  });

  it("counts exactly the goal as reached, and what is over it", () => {
    const { rerender } = render(<Meter value="50.00" />);
    expect(sentence()).toBe("You get free delivery");
    expect(bar()).toHaveAttribute("data-tone", "success");
    rerender(<Meter value={900} />);
    expect(sentence()).toBe("You get free delivery");
  });

  it("shows the goal without a bar for an empty cart, and for one that isn't known", () => {
    const { rerender } = render(<Meter value={0} />);
    expect(sentence()).toBe("Free delivery from €50");
    expect(bar()).toBeNull();
    for (const value of [null, Number.NaN, "", -3]) {
      rerender(<Meter value={value} variant="steps" goals={goals} />);
      expect(sentence()).toBe("Free delivery from €50");
      expect(bar()).toBeNull();
      expect(screen.queryByRole("list")).toBeNull();
    }
  });

  it("draws nothing without a goal", () => {
    const { container, rerender } = render(<Meter value={20} goal={0} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Meter value={20} goal={undefined} goals={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Meter value={20} goal={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("is about the next of several goals, whatever their order", () => {
    const { rerender } = render(<Meter value={20} goals={goals} />);
    expect(sentence()).toBe("€30 to free delivery");
    rerender(<Meter value={60} goals={goals} />);
    expect(sentence()).toBe("€20 to a free gift");
    rerender(<Meter value={80} goals={goals} />);
    expect(sentence()).toBe("You get free delivery and a free gift");
  });

  it("counts items without a currency", () => {
    const three = [{ at: 3, label: "3 for 2" }];
    const items = (value: number) => (
      <FreeShippingMeter unit="items" value={value} goals={three} locale="en-IE" />
    );
    const { rerender } = render(items(1));
    expect(sentence()).toBe("2 more for 3 for 2");
    rerender(items(0));
    expect(sentence()).toBe("3 for 2 from 3 items");
    rerender(items(3));
    expect(sentence()).toBe("You get 3 for 2");
  });

  it("marks the amount, and not the same figure in the goal's name", () => {
    const amount = () =>
      document.querySelector("[data-slot=free-shipping-meter-amount]")?.previousSibling
        ?.textContent;
    render(
      <FreeShippingMeter
        unit="items"
        value={0}
        goals={[{ at: 3, label: "3 for 2" }]}
        locale="en"
      />,
    );
    expect(sentence()).toBe("3 for 2 from 3 items");
    expect(amount()).toBe("3 for 2 from ");
  });

  it("speaks of one item, and keeps a comma in a goal's name", () => {
    const { rerender } = render(
      <FreeShippingMeter unit="items" value={0} goals={[{ at: 1, label: "a card" }]} locale="en" />,
    );
    expect(sentence()).toBe("A card from 1 item");
    rerender(<Meter value={9} goals={[{ at: 5, label: "free delivery, worldwide" }]} />);
    expect(sentence()).toBe("You get free delivery, worldwide");
  });

  it("takes what is left of an empty cart's sum for nothing", () => {
    render(<Meter value={0.1 + 0.2 - 0.3} />);
    expect(sentence()).toBe("Free delivery from €50");
    expect(bar()).toBeNull();
  });

  it("is written in another language, with the amount still marked", () => {
    render(
      <MoneyProvider currency="EUR" locale="de-DE">
        <FreeShippingMeter
          value={41.6}
          goal={50}
          labels={{
            goal: "kostenlosen Versand",
            missing: (left, goal) => `Noch ${left} bis zum ${goal}`,
          }}
        />
      </MoneyProvider>,
    );
    expect(sentence()).toBe("Noch 8,40\u00a0€ bis zum kostenlosen Versand");
    expect(document.querySelector("[data-slot=free-shipping-meter-amount]")).toHaveTextContent(
      "8,40 €",
    );
  });
});

describe("reaching a goal", () => {
  it("doesn't celebrate at first load, nor when the cart has only just been read", () => {
    const animate = watchLight();
    const { rerender } = render(<Meter value={70} />);
    expect(announced()).toBe("");
    rerender(<Meter key="late" value={null} />);
    rerender(<Meter key="late" value={70} />);
    expect(announced()).toBe("");
    expect(animate).not.toHaveBeenCalled();
  });

  it("says it once, and lights up once for each rise", () => {
    const animate = watchLight();
    const { rerender } = render(<Meter value={40} />);
    rerender(<Meter value={52} />);
    expect(announced()).toBe("You get free delivery");
    act(() => vi.advanceTimersByTime(6000));
    rerender(<Meter value={60} />);
    expect(announced()).toBe("");
    expect(animate).toHaveBeenCalledTimes(1);
    rerender(<Meter value={45} />);
    expect(announced()).toBe("€5 to free delivery");
    expect(animate).toHaveBeenCalledTimes(1);
    rerender(<Meter value={52} />);
    expect(announced()).toBe("You get free delivery");
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it("says nothing of the steps in between", () => {
    const { rerender } = render(<Meter value={10} />);
    rerender(<Meter value={20} />);
    expect(announced()).toBe("");
  });

  it("names the goal that was reached, though the sentence is about the next", () => {
    const { rerender } = render(<Meter value={40} goals={goals} />);
    rerender(<Meter value={60} goals={goals} />);
    expect(announced()).toBe("You get free delivery");
    expect(sentence()).toBe("€20 to a free gift");
  });

  it("isn't taken for a rise when another country has another goal", () => {
    const animate = watchLight();
    const { rerender } = render(<Meter value={40} />);
    rerender(<Meter value={41} goal={30} currency="CHF" />);
    expect(announced()).toBe("");
    expect(animate).not.toHaveBeenCalled();
  });

  it("can leave the page then, and still says it", () => {
    const { rerender } = render(<Meter value={40} hideReached />);
    rerender(<Meter value={52} hideReached />);
    expect(sentence()).toBeNull();
    expect(announced()).toBe("You get free delivery");
  });
});

describe("the steps", () => {
  it("are a list that says of each goal whether it is reached", () => {
    render(<Meter variant="steps" value={60} goals={goals} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Free delivery, reached");
    expect(items[1]).toHaveTextContent("A free gift, €20 to go");
  });

  it("puts names that would meet in two rows, and leaves out what fits in neither", () => {
    const near = [50, 54, 58, 100].map((at) => ({ at, label: `gift ${at}` }));
    render(<Meter variant="steps" value={10} goals={near} />);
    const rows = [...document.querySelectorAll("[data-slot=free-shipping-meter-name]")].map((el) =>
      el.getAttribute("data-side"),
    );
    expect(rows).toEqual(["below", "above", "below"]);
    expect(screen.getAllByRole("listitem")[2]).toHaveTextContent("Gift 58, €48 to go");
  });
});

it("hides the bar from screen readers, since the sentence says it all", () => {
  render(<Meter value={41.6} />);
  expect(screen.queryByRole("meter")).toBeNull();
  expect(bar()).toHaveAttribute("aria-valuetext", "€8.40 to free delivery");
  expect(screen.queryByRole("list")).toBeNull();
});

it("text alone has an icon and no bar, and with null not even that", () => {
  const { rerender } = render(<Meter variant="text" value={41.6} />);
  expect(bar()).toBeNull();
  expect(document.querySelector("svg")).not.toBeNull();
  rerender(<Meter variant="text" value={9} goals={[{ at: 50, label: "a gift", icon: null }]} />);
  expect(document.querySelector("svg")).toBeNull();
});

it("takes ref, className and attributes, and is drawn whole by a server", async () => {
  const ref = createRef<HTMLDivElement>();
  const { container } = render(
    <FreeShippingMeter
      ref={ref}
      className="mt-2"
      id="meter"
      value={20}
      goal={50}
      currency="EUR"
      locale="en-IE"
    />,
  );
  expect(ref.current).toHaveClass("mt-2");
  expect(ref.current).toHaveAttribute("id", "meter");
  expect(renderToString(<Meter value={20} />)).toContain("to free delivery");
  vi.useRealTimers();
  await expectNoA11yViolations(container);
});
