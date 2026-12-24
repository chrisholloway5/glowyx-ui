import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type PaymentKind, PaymentMark, PaymentMarks } from "./payment-mark.js";

const mark = () => document.querySelector("[data-slot=payment-mark]") as HTMLElement;
const kinds = [
  "card",
  "bank",
  "wallet",
  "invoice",
  "later",
  "cash",
  "gift-card",
  "transfer",
  "coin",
] as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PaymentMark", () => {
  it("is hidden without a label, and an image with one", () => {
    const { rerender } = render(<PaymentMark kind="bank" />);
    expect(mark()).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<PaymentMark kind="bank" label="Direct debit" />);
    expect(screen.getByRole("img", { name: "Direct debit" })).toBe(mark());
    expect(mark()).not.toHaveAttribute("aria-hidden");
  });

  it("has a drawing of its own for each kind, and the card for one it doesn't know", () => {
    const draw = (kind: string) => {
      const { unmount } = render(<PaymentMark kind={kind as PaymentKind} />);
      const drawing = mark().querySelector("svg")?.innerHTML;
      unmount();
      return drawing;
    };
    expect(new Set(kinds.map(draw)).size).toBe(kinds.length);
    expect(draw("quantum")).toBe(draw("card"));
    expect(draw("constructor")).toBe(draw("card"));
  });

  it("draws letters in place of the icon, and cuts more than four with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<PaymentMark initials="VBK" />);
    expect(mark()).toHaveTextContent(/^VBK$/);
    expect(mark().querySelector("svg")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    rerender(<PaymentMark initials="VALLEY" />);
    expect(mark()).toHaveTextContent(/^VALL$/);
    rerender(<PaymentMark initials="VALLEY" size="lg" />);
    expect(warn).toHaveBeenCalledTimes(1);
    rerender(<PaymentMark initials=" " />);
    expect(mark().querySelector("svg")).not.toBeNull();
  });

  it("stands your own mark on white in every variant, and never in the text's colour", () => {
    for (const variant of ["plain", "outline", "mono"] as const) {
      const { unmount } = render(
        <PaymentMark variant={variant} label="Example Pay">
          <img src="/example.svg" alt="" />
        </PaymentMark>,
      );
      expect(mark()).toHaveClass("bg-white", "forced-color-adjust-none", "w-9.5");
      expect(mark()).not.toHaveClass("bg-card");
      expect(mark()).not.toHaveClass("text-current");
      unmount();
    }
  });

  it("keeps the icon behind your own mark, for when its picture is missing", () => {
    render(
      <PaymentMark kind="wallet">
        <img src="/example.svg" alt="" />
      </PaymentMark>,
    );
    expect(document.querySelector("[data-slot=payment-mark-fallback] svg")).not.toBeNull();
  });

  it("merges className last, forwards its ref and renders on a server", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<PaymentMark ref={ref} className="bg-muted" />);
    expect(ref.current).toHaveClass("bg-muted");
    expect(ref.current).not.toHaveClass("bg-card");
    expect(renderToString(<PaymentMark label="Card" />)).toContain("svg");
  });
});

describe("PaymentMarks", () => {
  const names = ["Card", "Direct debit", "Wallet", "Invoice", "Cash"];
  const marks = names.map((name) => <PaymentMark key={name} label={name} />);

  it("is a named list", async () => {
    const { container } = render(<PaymentMarks>{marks}</PaymentMarks>);
    expect(screen.getByRole("list", { name: "We accept" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(document.querySelector("[data-slot=payment-marks-more]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("names what is behind the number", () => {
    const { rerender } = render(<PaymentMarks max={3}>{marks}</PaymentMarks>);
    expect(screen.getAllByRole("img")).toHaveLength(3);
    const more = document.querySelector("[data-slot=payment-marks-more]") as HTMLElement;
    expect(more).toHaveTextContent("+2");
    expect(more).toHaveTextContent("and 2 more: Invoice, Cash");
    expect(more).toHaveAttribute("title", "and 2 more: Invoice, Cash");
    rerender(
      <PaymentMarks max={1} moreLabel={(count, rest) => `${count} weitere: ${rest.join(" · ")}`}>
        <PaymentMark label="Karte" />
        <PaymentMark />
      </PaymentMarks>,
    );
    expect(screen.getByText("1 weitere:")).toBeInTheDocument();
  });

  it("draws nothing without marks", () => {
    const { container } = render(<PaymentMarks>{[]}</PaymentMarks>);
    expect(container).toBeEmptyDOMElement();
  });
});
