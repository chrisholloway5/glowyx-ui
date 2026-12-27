import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailFrame } from "./email-frame.js";
import { EmailFacts, EmailLines, EmailTotals } from "./email-lines.js";
import { EmailLink } from "./email-text.js";

const send = (children: ReactNode) =>
  renderEmail(<EmailFrame title="Your order">{children}</EmailFrame>);
const euro = { currency: "EUR", locale: "en-IE" } as const;
const items = [
  {
    name: "Linen shirt",
    detail: "Size M, moss",
    quantity: 2,
    total: "88.00",
    image: "https://alder.example/shirt.jpg",
  },
  { name: "Wool socks", total: 1200, href: "https://alder.example/socks" },
];
const many = (count: number) =>
  Array.from({ length: count }, (_, at) => ({ name: `Thing ${at + 1}`, total: "1.00" }));

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("EmailLines", () => {
  it("is a table with headings that only readers get", () => {
    render(<EmailLines items={items} {...euro} />);
    const table = screen.getByRole("table");
    const headings = within(table).getAllByRole("columnheader");
    expect(headings.map((heading) => heading.textContent)).toEqual(["Item", "Total"]);
    for (const heading of headings) {
      expect(heading).toBeVisible();
      expect(heading).toHaveStyle({ fontSize: "1px", height: "1px" });
    }
    // The picture's cell has the heading of the name.
    expect(headings[0]).toHaveAttribute("colspan", "2");
    expect(within(table).getAllByRole("row")).toHaveLength(3);
  });

  it("keeps prices in one line, whatever the language writes between", () => {
    render(<EmailLines items={items} currency="EUR" locale="de-DE" />);
    const price = screen.getByText(/1\.200,00/);
    expect(price.textContent).toBe("1.200,00\u00a0€");
    expect(price).toHaveStyle({ whiteSpace: "nowrap", textAlign: "end" });
    const count = screen.getByText("× 2");
    expect(count.textContent).toBe("×\u00a02");
    expect(count).toHaveStyle({ whiteSpace: "nowrap" });
  });

  it("carries on without pictures, and hides those from readers that stand beside a name", () => {
    const { container, rerender } = render(<EmailLines items={items} {...euro} />);
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    rerender(<EmailLines items={items.slice(1)} {...euro} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "Wool socks ×\u00a01",
      "€1,200.00",
    ]);
  });

  it("cuts a long list, and counts the others", () => {
    const { rerender } = render(<EmailLines items={many(14)} {...euro} />);
    expect(screen.getAllByText(/^Thing/)).toHaveLength(10);
    expect(screen.getByText("and 4 more")).toBeInTheDocument();
    // Eleven are shown: a line that counts one takes as much room.
    rerender(<EmailLines items={many(11)} {...euro} />);
    expect(screen.getAllByText(/^Thing/)).toHaveLength(11);
    expect(screen.queryByText(/more$/)).toBeNull();
    rerender(
      <EmailLines items={many(5)} limit={3} moreHref="https://alder.example/o/7" {...euro} />,
    );
    expect(screen.getByRole("link", { name: "and 2 more" })).toHaveAttribute(
      "href",
      "https://alder.example/o/7",
    );
  });

  it("draws nothing without any", () => {
    const { container } = render(<EmailLines items={[]} {...euro} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("reads well as text, with its sums", async () => {
    const { text, problems } = await send(
      <>
        <EmailLines items={items} {...euro} />
        <EmailTotals
          rows={[
            { label: "Goods", amount: "1288.00" },
            { label: "Delivery", text: "Free" },
            { label: "Total", amount: "1288.00", strong: true },
          ]}
          {...euro}
        />
      </>,
    );
    expect(problems).toEqual([]);
    expect(text).toBe(
      [
        "Linen shirt × 2",
        "Size M, moss  €88.00",
        "Wool socks (https://alder.example/socks) × 1  €1,200.00",
        "Goods  €1,288.00",
        "Delivery  Free",
        "Total  €1,288.00",
        "",
      ].join("\n"),
    );
  });
});

describe("EmailTotals", () => {
  it("breaks words that stand for a sum, and a label only within a very long word", () => {
    render(
      <EmailTotals
        {...euro}
        rows={[
          { label: "Delivery", text: "Free until the end of March" },
          { label: "Zahlungsabwicklungsgebühr", amount: "1.00" },
        ]}
      />,
    );
    const words = screen.getByText("Free until the end of March");
    expect(words).toHaveStyle({ whiteSpace: "normal" });
    expect(screen.getByText("€1.00")).toHaveStyle({ whiteSpace: "nowrap" });
    const breaks = (name: string) =>
      screen.getByRole("rowheader", { name }).style.getPropertyValue("word-break");
    expect(breaks("Delivery")).toBe("");
    expect(breaks("Zahlungsabwicklungsgebühr")).toBe("break-word");
  });

  it("names each sum, in the money's own way, and the one that counts is strong", () => {
    render(
      <EmailTotals
        currency="JPY"
        locale="ja-JP"
        rows={[
          { label: "Goods", amount: 1200 },
          { label: "Total", amount: 1700, strong: true },
        ]}
      />,
    );
    const total = screen.getByRole("rowheader", { name: "Total" });
    expect(total).toHaveStyle({ fontWeight: 600 });
    expect(total.nextElementSibling).toHaveTextContent(/^\D1,700$/);
    expect(screen.getByRole("rowheader", { name: "Goods" })).toHaveStyle({ fontWeight: 400 });
  });
});

describe("EmailFacts", () => {
  const facts = [
    { label: "Order", value: "2041" },
    { label: "Placed on", value: "3 March" },
    { label: "Goes to", value: <EmailLink href="https://alder.example/a">4 Mill Lane</EmailLink> },
  ];

  it("has a row for each, or two beside each other", async () => {
    render(<EmailFacts facts={facts} />);
    expect(screen.getAllByRole("rowheader").map((label) => label.textContent)).toEqual([
      "Order",
      "Placed on",
      "Goes to",
    ]);
    expect((await send(<EmailFacts facts={facts} />)).text).toBe(
      "Order  2041\nPlaced on  3 March\nGoes to  4 Mill Lane (https://alder.example/a)\n",
    );
    const two = await send(<EmailFacts facts={facts} columns={2} />);
    expect(two.problems).toEqual([]);
    expect(two.text).toBe(
      "Order\n2041\n\nPlaced on\n3 March\n\nGoes to\n4 Mill Lane (https://alder.example/a)\n",
    );
    expect(two.html.match(/max-width:263px/g)).toHaveLength(4);
  });
});
