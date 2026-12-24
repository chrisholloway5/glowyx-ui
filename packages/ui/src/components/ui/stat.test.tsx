import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Stat,
  StatChange,
  type StatChangeProps,
  StatChart,
  StatDetail,
  StatGroup,
  StatLabel,
  StatValue,
} from "./stat.js";

const slot = (name: string) => document.querySelector(`[data-slot=stat-${name}]`) as HTMLElement;

/** What a screen reader reads: without what is hidden from it. */
function read(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) hidden.remove();
  return copy.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

describe("Stat", () => {
  it("is a group named by its label, wherever that stands", () => {
    render(
      <Stat>
        <StatValue value={48200} format={{ style: "currency", currency: "USD" }} locale="en-US" />
        <StatLabel help="Without taxes.">Revenue</StatLabel>
      </Stat>,
    );
    const stat = screen.getByRole("group", { name: "Revenue" });
    expect(stat).toHaveTextContent("$48,200.00");
  });

  it("takes a name of the caller's, and has no role without any", () => {
    const { rerender } = render(<Stat aria-label="Orders" />);
    expect(screen.getByRole("group", { name: "Orders" })).toBeInTheDocument();
    rerender(<Stat data-testid="bare" />);
    expect(screen.getByTestId("bare")).not.toHaveAttribute("role");
  });

  it("is a link named by all that is in it", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Stat ref={ref} render={<a href="/orders" />} className="rounded-none">
        <StatLabel>Orders</StatLabel>
        <StatValue value={12} locale="en-US" />
      </Stat>,
    );
    expect(screen.getByRole("link", { name: /Orders\s*12/ })).toBe(ref.current);
    expect(ref.current).toHaveClass("rounded-none");
    expect(ref.current).not.toHaveClass("rounded-xl");
  });

  it("says that it loads, and keeps what was there for its size", () => {
    render(
      <Stat loading loadingLabel="Lädt">
        <StatLabel>Orders</StatLabel>
        <StatValue value={12} />
      </Stat>,
    );
    expect(screen.getByRole("group", { name: "Orders" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Lädt")).toBeInTheDocument();
    expect(slot("value-content")).toHaveTextContent("12");
    expect(slot("value-content")).toHaveClass("group-data-loading/stat:invisible");
  });

  it("explains its figure", async () => {
    render(
      <Stat>
        <StatLabel help="Paid orders, without returns.">Orders</StatLabel>
      </Stat>,
    );
    await userEvent.click(screen.getByRole("button", { name: "About this figure" }));
    expect(await screen.findByRole("dialog", { name: "About this figure" })).toHaveTextContent(
      "Paid orders, without returns.",
    );
  });

  it("renders on a server", () => {
    expect(
      renderToString(
        <Stat>
          <StatLabel>Orders</StatLabel>
          <StatValue value={1200} />
          <StatDetail>Since Monday</StatDetail>
          <StatChart />
        </Stat>,
      ),
    ).toContain("1,200");
  });
});

describe("StatValue", () => {
  it.each([null, undefined, Number.NaN])("shows a dash for %s, and says so", (value) => {
    render(<StatValue value={value} />);
    expect(slot("value")).toHaveTextContent("–");
    expect(read(slot("value"))).toBe("No value");
  });

  it("has a short form for a long figure, which only the eye gets", () => {
    render(
      <StatValue
        value={1234567.89}
        format={{ style: "currency", currency: "USD" }}
        locale="en-US"
      />,
    );
    const short = slot("figure-short");
    expect(short).toHaveTextContent("$1.2M");
    expect(short).toHaveAttribute("title", "$1,234,567.89");
    expect(read(slot("value"))).toBe("$1,234,567.89");
  });

  it("has none for a figure that always fits, and takes children in its place", () => {
    const { rerender } = render(<StatValue value={1234567} locale="en-US" />);
    expect(slot("figure-short")).toBeNull();
    rerender(<StatValue>3 of 5</StatValue>);
    expect(slot("value")).toHaveTextContent("3 of 5");
  });
});

describe("StatChange", () => {
  const change = (props: StatChangeProps) => {
    const view = render(<StatChange locale="en-US" {...props} />);
    const element = slot("change");
    const { verdict = "none", direction = "none" } = element.dataset;
    const answer = { verdict, direction, read: read(element), seen: element.textContent };
    view.unmount();
    return answer;
  };

  it("lets `good` decide the colour, not the sign", () => {
    expect(change({ value: 0.12 })).toMatchObject({ verdict: "good", direction: "up" });
    expect(change({ value: -0.12 })).toMatchObject({ verdict: "bad", direction: "down" });
    expect(change({ value: -0.12, good: "down" })).toMatchObject({ verdict: "good" });
    expect(change({ value: 0.12, good: "down" })).toMatchObject({ verdict: "bad" });
    expect(change({ value: 0.12, good: "neither" })).toMatchObject({ verdict: "none" });
  });

  it("says the direction in words", () => {
    expect(change({ value: 0.12, from: "from last month" })).toMatchObject({
      read: "Up 12%from last month",
      seen: expect.stringContaining("+12%"),
    });
    expect(change({ value: -0.004, downLabel: "Gesunken um" }).read).toBe("Gesunken um 0.4%");
  });

  it("takes any number with a format", () => {
    const format = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
    const { read: words, seen } = change({ value: -300, format });
    expect(words).toBe("Down $300");
    expect(seen).toContain("\u2212$300");
  });

  it("has no direction for what its format writes as 0", () => {
    const whole = { maximumFractionDigits: 0 };
    const none = { direction: "none", verdict: "none", read: "No change" };
    expect(change({ value: 0.3, format: whole })).toMatchObject(none);
    expect(change({ value: -0.001, format: { ...whole, style: "percent" } })).toMatchObject(none);
    // Digits of another script are digits too.
    const arabic = { numberingSystem: "arab" } as Intl.NumberFormatOptions;
    expect(change({ value: 3, format: arabic })).toMatchObject({ direction: "up" });
  });

  it.each([0, -0, 0.0001])("has no direction for %s", (value) => {
    expect(change({ value, from: "from May" })).toMatchObject({
      direction: "none",
      verdict: "none",
      read: "No changefrom May",
    });
  });

  it.each([null, undefined, Number.NaN, Number.POSITIVE_INFINITY])(
    "has no earlier value for %s",
    (value) => {
      expect(change({ value, from: "from May" }).read).toBe("No earlier value");
    },
  );
});

describe("StatGroup", () => {
  it("is a named list of its tiles", () => {
    render(
      <StatGroup label="This month" columns={3}>
        <Stat>
          <StatLabel>Orders</StatLabel>
        </Stat>
        {null}
        <Stat>
          <StatLabel>Returns</StatLabel>
        </Stat>
      </StatGroup>,
    );
    const list = screen.getByRole("list", { name: "This month" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByRole("group", { name: "Returns" })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    render(
      <StatGroup label="This month" lines>
        <Stat>
          <StatLabel help="Paid orders.">Orders</StatLabel>
          <StatValue value={1200} />
          <StatChange value={0.1} from="from May" />
        </Stat>
        <Stat loading>
          <StatLabel>Returns</StatLabel>
          <StatValue value={null} />
        </Stat>
      </StatGroup>,
    );
    await expectNoA11yViolations(document.body);
  });
});
