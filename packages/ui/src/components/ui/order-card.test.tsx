import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  OrderCard,
  OrderCardActions,
  OrderCardHeader,
  OrderCardItems,
  type OrderCardProps,
  OrderCardStatus,
} from "./order-card.js";
// The card fetches it after the page. Here it is ready, or a busy computer would load it within the test's wait.
import "./menu.js";

const order: OrderCardProps = {
  number: 10482,
  status: { label: "Arrives Tuesday", tone: "info", detail: "2 of 3 delivered" },
  placedAt: "2026-03-05T23:30:00Z",
  timeZone: "Europe/Berlin",
  total: "84.50",
  currency: "EUR",
  locale: "en-GB",
};
const goods = [
  { name: "Linen shirt", image: "/shirt.jpg" },
  { name: "Canvas shoe", image: "/shoe.jpg", quantity: 2 },
  { name: "Mug" },
  { name: "Bowl", image: <svg /> },
  { name: "Lamp", quantity: 2 },
  { name: "Chair" },
];

describe("OrderCard", () => {
  it("is an article whose headline is the state, and the link", () => {
    const ref = createRef<HTMLElement>();
    render(<OrderCard {...order} ref={ref} href="/orders/10482" className="mt-2" id="one" />);
    const card = screen.getByRole("article", { name: "Order 10482, Arrives Tuesday" });
    expect(card).toBe(ref.current);
    expect(card).toHaveClass("mt-2");
    expect(card).toHaveAttribute("id", "one");
    const link = within(screen.getByRole("heading", { level: 3 })).getByRole("link", {
      name: "Arrives Tuesday, order 10482",
    });
    expect(link).toHaveAttribute("href", "/orders/10482");
    expect(link).toHaveTextContent("Arrives Tuesday");
    expect(card).toHaveTextContent("2 of 3 delivered");
    expect(card).toHaveTextContent("€84.50");
  });

  it("has no link without an address", () => {
    render(<OrderCard {...order} headingLevel={4} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("heading", { level: 4, name: "Arrives Tuesday" })).toBeInTheDocument();
  });

  it("dates the order by the shop's clock, and leaves a day as it is", () => {
    const { rerender } = render(<OrderCard {...order} />);
    // 23:30 in UTC is the next day in Berlin.
    expect(screen.getByText("6 Mar 2026")).toHaveAttribute("datetime", "2026-03-05T23:30:00.000Z");
    rerender(<OrderCard {...order} placedAt="2026-03-05" timeZone="Pacific/Honolulu" />);
    expect(screen.getByText("5 Mar 2026")).toHaveAttribute("datetime", "2026-03-05");
  });

  it("writes the words in another language, wherever they put the number", () => {
    render(
      <OrderCard
        {...order}
        locale="de-DE"
        labels={{ order: (number) => `Bestellung ${number} (Netz)`, name: (a, b) => `${b}: ${a}` }}
      />,
    );
    expect(
      screen.getByRole("article", { name: "Arrives Tuesday: Bestellung 10482 (Netz)" }),
    ).toHaveTextContent(/Bestellung 10482 \(Netz\) · 06\.03\.2026.*84,50\s€/);
    expect(screen.getByText("10482")).toHaveAttribute("data-slot", "order-card-number");
  });

  it("writes a total of nothing as an amount, and draws none without one", () => {
    const { rerender } = render(<OrderCard {...order} total={0} />);
    expect(screen.getByText("€0.00")).toBeInTheDocument();
    rerender(<OrderCard number="A1" status={{ label: "Being packed" }} placedAt={null} />);
    expect(document.querySelector("[data-slot=order-card-total]")).toBeNull();
    expect(document.querySelector("time")).toBeNull();
  });

  it("keeps the line at the top within its ends, and hides it from screen readers", () => {
    render(<OrderCard {...order} progress={1.4} />);
    expect(document.querySelector("[data-slot=order-card-progress]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(document.querySelector("[data-slot=order-card-indicator]")).toHaveStyle({
      width: "100%",
    });
  });

  it("lets the headline say something else than the card's state", () => {
    render(
      <OrderCard {...order}>
        <OrderCardHeader>
          <OrderCardStatus label="Delivered" tone="success" detail="Left at the door" />
        </OrderCardHeader>
      </OrderCard>,
    );
    expect(screen.getByRole("heading", { name: "Delivered" })).toBeInTheDocument();
    expect(screen.getByText("Left at the door")).toBeInTheDocument();
  });

  it("is drawn by a server", () => {
    expect(renderToString(<OrderCard {...order} />)).toContain("6 Mar 2026");
  });
});

describe("OrderCardItems", () => {
  it("names each picture, and counts the rest in pieces", () => {
    render(
      <OrderCard {...order}>
        <OrderCardItems items={goods} />
      </OrderCard>,
    );
    expect(
      screen.getAllByRole("img").map((image) => image.getAttribute("alt") ?? image.ariaLabel),
    ).toMatchInlineSnapshot(`
        [
          "Linen shirt",
          "2 × Canvas shoe",
          "Mug",
          "Bowl",
        ]
      `);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByText("+3")).toBeInTheDocument();
    expect(screen.getByText("3 more items")).toBeInTheDocument();
  });

  it("keeps the drawing for a missing picture in the middle", () => {
    render(
      <OrderCard {...order}>
        <OrderCardItems items={[{ name: "Mug" }]} />
      </OrderCard>,
    );
    expect(document.querySelector("[data-slot=image-placeholder]")).toHaveClass("flex");
  });

  it("writes the name of a single thing beside its picture, once", () => {
    render(
      <OrderCard {...order}>
        <OrderCardItems items={goods.slice(0, 1)} />
      </OrderCard>,
    );
    expect(screen.getByText("Linen shirt")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("writes the names as a sentence", () => {
    render(
      <OrderCard {...order}>
        <OrderCardItems items={goods} look="names" limit={2} />
      </OrderCard>,
    );
    expect(screen.getByText("Linen shirt, 2 × Canvas shoe and 5 more items")).toBeInTheDocument();
  });

  it("dims the pictures of a cancelled order and not the words", () => {
    render(
      <OrderCard {...order} cancelled>
        <OrderCardItems items={goods.slice(0, 1)} />
      </OrderCard>,
    );
    expect(document.querySelector("[data-slot=image]")).toHaveClass("opacity-50");
    expect(screen.getByText("Linen shirt").closest(".opacity-50")).toBeNull();
  });
});

describe("OrderCardActions", () => {
  it("names each with the order, folds the others, and follows no link by a button", async () => {
    const onReturn = vi.fn();
    const onFollow = vi.fn((event: Event) => event.preventDefault());
    document.addEventListener("click", onFollow);
    render(
      <OrderCard {...order} href="/orders/10482">
        <OrderCardHeader />
        <OrderCardActions
          actions={[
            { label: "Track parcel", href: "/track" },
            { label: "Buy again", onClick: () => {} },
            { label: "Return items", onClick: onReturn },
            { label: "Invoice", href: "/invoice" },
          ]}
        >
          <span>Until 4 April</span>
        </OrderCardActions>
      </OrderCard>,
    );
    expect(screen.getByRole("link", { name: "Track parcel, order 10482" })).toHaveAttribute(
      "href",
      "/track",
    );
    const button = screen.getByRole("button", { name: "Buy again, order 10482" });
    await userEvent.click(button);
    const [event] = onFollow.mock.calls[0] ?? [];
    expect(event?.target).toBe(button);
    document.removeEventListener("click", onFollow);
    expect(screen.queryByText("Return items")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "More actions for order 10482" }));
    expect(await screen.findByRole("menuitem", { name: "Invoice" })).toHaveAttribute(
      "href",
      "/invoice",
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "Return items" }));
    expect(onReturn).toHaveBeenCalledTimes(1);
  });

  it("shows that an action is on its way, and takes no second press meanwhile", async () => {
    let finish = () => {};
    const onClick = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(
      <OrderCard {...order}>
        <OrderCardActions actions={[{ label: "Buy again", onClick }]} />
      </OrderCard>,
    );
    const button = screen.getByRole("button", { name: "Buy again, order 10482" });
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <OrderCard {...order} href="/orders/10482" progress={0.5}>
        <OrderCardHeader />
        <OrderCardItems items={goods} />
        <OrderCardActions
          fold={1}
          actions={[
            { label: "Track parcel", href: "/track" },
            { label: "Return items", disabled: true },
          ]}
        />
      </OrderCard>,
    );
    await expectNoA11yViolations(container);
  });

  it("says where a part belongs that stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OrderCardActions />)).toThrow(/OrderCardActions must be placed inside/);
    vi.restoreAllMocks();
  });
});
