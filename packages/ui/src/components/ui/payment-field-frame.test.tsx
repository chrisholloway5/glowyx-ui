import { act, render, renderHook, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { FieldVariantProvider } from "../../hooks/field-variant-provider.js";
import {
  PaymentFieldFrame,
  type PaymentFieldFrameProps,
  PaymentFieldRow,
  useTokenStyles,
} from "./payment-field-frame.js";

const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=payment-field-${name}]`) as HTMLElement;

function Frame(props: Partial<PaymentFieldFrameProps>) {
  return (
    <PaymentFieldFrame label="Card number" {...props}>
      <div data-testid="mount" />
    </PaymentFieldFrame>
  );
}

describe("PaymentFieldFrame", () => {
  it("is a named group without an input or a label element of its own", async () => {
    const { container } = render(<Frame complete error="Too short." />);
    expect(screen.getByRole("group", { name: "Card number" })).toHaveAccessibleDescription(
      "Too short.",
    );
    expect(container.querySelector("input, select, textarea, label, [tabindex]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("says its states on the box", () => {
    const { rerender } = render(<Frame />);
    for (const state of ["focused", "invalid", "complete", "disabled", "loading"]) {
      expect(slot("box")).not.toHaveAttribute(`data-${state}`);
      rerender(<Frame {...{ [state]: true }} />);
      expect(slot("box")).toHaveAttribute(`data-${state}`);
      rerender(<Frame />);
    }
    // Nothing that is out of use shows a focus.
    rerender(<Frame focused disabled />);
    expect(slot("box")).not.toHaveAttribute("data-focused");
  });

  it("is invalid with an error, unless it is told otherwise", () => {
    const { rerender } = render(<Frame error="Too short." />);
    expect(slot("box")).toHaveAttribute("data-invalid");
    rerender(<Frame error="Too short." invalid={false} />);
    expect(slot("box")).not.toHaveAttribute("data-invalid");
    rerender(<Frame error="" />);
    expect(slot("box")).not.toHaveAttribute("data-invalid");
    expect(document.querySelector("[data-slot=payment-field-error]")).toBeNull();
  });

  it("asks for the focus when the label or the room around the field is pressed", async () => {
    const onLabelPress = vi.fn();
    const onHelp = vi.fn();
    const { rerender } = render(
      <Frame
        onLabelPress={onLabelPress}
        end={
          <button type="button" onClick={onHelp}>
            Help
          </button>
        }
      />,
    );
    await userEvent.click(screen.getByText("Card number"));
    await userEvent.click(slot("box"));
    expect(onLabelPress).toHaveBeenCalledTimes(2);
    await userEvent.click(screen.getByRole("button", { name: "Help" }));
    expect(onHelp).toHaveBeenCalledTimes(1);
    expect(onLabelPress).toHaveBeenCalledTimes(2);
    for (const state of [{ disabled: true }, { loading: true }, { notice: "Not loaded." }]) {
      rerender(<Frame onLabelPress={onLabelPress} {...state} />);
      await userEvent.click(screen.getByText("Card number"));
    }
    expect(onLabelPress).toHaveBeenCalledTimes(2);
  });

  it("leaves a press alone in what a help button has opened elsewhere on the page", async () => {
    const onLabelPress = vi.fn();
    render(
      <Frame
        onLabelPress={onLabelPress}
        end={createPortal(
          <div>
            <p>The three digits on the back.</p>
            <button type="button">Close</button>
          </div>,
          document.body,
        )}
      />,
    );
    await userEvent.click(screen.getByText("The three digits on the back."));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onLabelPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("puts a notice into a live region that is there before", () => {
    const { rerender } = render(<Frame loading />);
    const region = slot("notice");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toBeEmptyDOMElement();
    rerender(<Frame notice="The card field didn't load." />);
    expect(slot("notice")).toBe(region);
    expect(region).toHaveTextContent("The card field didn't load.");
  });

  it("keeps the provider's element while it loads and when that failed", () => {
    const { rerender } = render(<Frame loading />);
    const mount = screen.getByTestId("mount");
    expect(slot("mount")).toHaveClass("invisible");
    expect(slot("skeleton")).toBeInTheDocument();
    expect(screen.getByRole("group")).toHaveAttribute("aria-busy", "true");
    rerender(<Frame notice={<button type="button">Try again</button>} />);
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(slot("mount")).toHaveClass("invisible");
    rerender(<Frame />);
    expect(screen.getByTestId("mount")).toBe(mount);
    expect(slot("mount")).not.toHaveClass("invisible");
    expect(document.querySelector("[data-slot=payment-field-skeleton]")).toBeNull();
  });

  it("puts an error into a live region that is there before, once", () => {
    const { rerender } = render(<Frame />);
    const region = slot("messages");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toBeEmptyDOMElement();
    rerender(<Frame error="This card number is too short." />);
    expect(slot("messages")).toBe(region);
    expect(region).toHaveTextContent("This card number is too short.");
    expect(screen.getAllByText("This card number is too short.")).toHaveLength(1);
    expect(document.querySelector("[role=alert], [role=status]")).toBeNull();
  });

  it("keeps room for the check from the start, and names it when it shows", () => {
    const { rerender } = render(<Frame />);
    expect(slot("check")).toBeNull();
    rerender(<Frame complete={false} />);
    expect(slot("check")).toHaveClass("opacity-0");
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<Frame complete completeLabel="Vollständig" />);
    expect(screen.getByRole("img", { name: "Vollständig" })).not.toHaveClass("opacity-0");
  });

  it("takes its look from around it, and its own first", () => {
    const { rerender } = render(
      <FieldVariantProvider variant="soft">
        <Frame />
      </FieldVariantProvider>,
    );
    expect(slot("box")).toHaveAttribute("data-variant", "soft");
    rerender(
      <FieldVariantProvider variant="soft">
        <Frame variant="outline" size="lg" minHeight={80} />
      </FieldVariantProvider>,
    );
    expect(slot("box")).toHaveAttribute("data-variant", "outline");
    expect(defaultClasses(slot("box"))).toEqual(expect.arrayContaining(["min-h-11"]));
    expect(slot("box")).toHaveStyle({ minHeight: "80px" });
  });

  it("merges className last, forwards its ref and renders on a server", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <PaymentFieldFrame ref={ref} label="Card number" className="flex-row">
        <div />
      </PaymentFieldFrame>,
    );
    expect(ref.current).toHaveClass("flex-row");
    expect(ref.current).not.toHaveClass("flex-col");
    expect(renderToString(<Frame error="Too short." />)).toContain("Too short.");
  });
});

describe("PaymentFieldRow", () => {
  it("shows one label and one place for every message", async () => {
    const onLabelPress = vi.fn();
    const { container, rerender } = render(
      <PaymentFieldRow label="Card details" size="sm" onLabelPress={onLabelPress}>
        <Frame />
        <Frame label="Security code" />
      </PaymentFieldRow>,
    );
    expect(screen.getByRole("group", { name: "Card details" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Security code" })).toBeInTheDocument();
    expect(screen.getByText("Security code")).toHaveClass("sr-only");
    expect(slot("box")).toHaveAttribute("data-size", "sm");
    await userEvent.click(screen.getByText("Card details"));
    expect(onLabelPress).toHaveBeenCalledTimes(1);

    const regions = document.querySelectorAll("[data-slot=payment-field-messages]");
    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveAttribute("aria-live", "polite");
    rerender(
      <PaymentFieldRow label="Card details">
        <Frame />
        <Frame label="Security code" error="The code has three digits." />
      </PaymentFieldRow>,
    );
    expect(regions[0]).toHaveTextContent("The code has three digits.");
    expect(screen.getByRole("group", { name: "Security code" })).toHaveAccessibleDescription(
      "The code has three digits.",
    );
    await expectNoA11yViolations(container);
    // In the order of the fields, whichever was wrong first.
    rerender(
      <PaymentFieldRow label="Card details">
        <Frame error="The number is too short." />
        <Frame label="Security code" error="The code has three digits." />
      </PaymentFieldRow>,
    );
    expect(regions[0]).toHaveTextContent(
      /^The number is too short\. ?The code has three digits\.$/,
    );
  });
});

describe("useTokenStyles", () => {
  it("reads the page once there is one, and again when a class changes around it", async () => {
    const { result } = renderHook(() => useTokenStyles());
    const first = result.current;
    expect(first).toMatchObject({ colorScheme: "light" });
    expect(document.body.querySelector(".glowyx")).toBeNull();
    await act(async () => {
      document.documentElement.classList.add("other");
    });
    // Nothing that counts has changed, so nothing renders again.
    expect(result.current).toBe(first);
    document.documentElement.classList.remove("other");
  });
});
