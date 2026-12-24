import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  type CouponAnswer,
  type CouponCode,
  CouponField,
  CouponFieldChip,
  type CouponFieldProps,
} from "./coupon-field.js";

const field = () => screen.getByRole("textbox", { name: "Discount code" });
const applyButton = () => screen.getByRole("button", { name: "Apply" });

/** A cart that knows SPRING, and refuses the rest. */
function Cart({ initial = [], ...props }: CouponFieldProps & { initial?: CouponCode[] }) {
  const [codes, setCodes] = useState(initial);
  return (
    <CouponField
      currency="EUR"
      locale="en-IE"
      codes={codes}
      onApply={async (code) => {
        if (code !== "SPRING") return { error: code === "OLD" ? "Expired on 3 May." : "" };
        setCodes((now) => [...now, { code, label: "10% off", saving: "9.80" }]);
      }}
      onRemove={(code) => setCodes((now) => now.filter((one) => one.code !== code))}
      {...props}
    />
  );
}

describe("CouponField", () => {
  it("is a link that opens the field and gives it the focus", async () => {
    const onOpenChange = vi.fn();
    render(<Cart onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    const link = screen.getByRole("button", { name: "Add a discount code" });
    expect(link).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(link);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(field()).toHaveFocus();
  });

  it("applies with Enter and doesn't send the form around it", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Cart defaultOpen />
        <button type="submit">Pay</button>
      </form>,
    );
    await userEvent.type(field(), "SPRING{Enter}");
    expect(await screen.findByText("SPRING")).toBeVisible();
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    await userEvent.click(applyButton());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("leaves Enter to a keyboard that is still making a word", () => {
    const onApply = vi.fn();
    render(<Cart defaultCode="SPRING" onApply={onApply} />);
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(onApply).not.toHaveBeenCalled();
  });

  it("keeps a refused code with its reason, selects it, and forgets the reason on typing", async () => {
    render(<Cart defaultCode="OLD" />);
    await userEvent.click(applyButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Expired on 3 May.");
    expect(field()).toHaveValue("OLD");
    expect(field()).toBeInvalid();
    expect(field()).toHaveAccessibleDescription(/Expired on 3 May\./);
    await userEvent.click(field());
    const input = field() as HTMLInputElement;
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3]);
    await userEvent.type(field(), "X");
    expect(field()).not.toHaveAttribute("aria-invalid");
    expect(field()).not.toHaveAttribute("aria-describedby");
  });

  it("says that a code isn't known when the refusal has no reason", async () => {
    render(<Cart defaultCode="spring" />);
    await userEvent.click(applyButton());
    expect(await screen.findByText(/This code is not known/)).toBeVisible();
  });

  it("says that it could not check when the request fails, and keeps the text", async () => {
    const onError = vi.fn();
    const failure = new Error("offline");
    render(<Cart defaultCode="SPRING" onError={onError} onApply={() => Promise.reject(failure)} />);
    await userEvent.click(applyButton());
    expect(await screen.findByText(/Could not check the code/)).toBeVisible();
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
    expect(field()).toHaveValue("SPRING");
  });

  it("sends nothing for a code that counts already, nor for an empty field", async () => {
    const onApply = vi.fn();
    render(<Cart defaultOpen initial={[{ code: "SPRING" }]} onApply={onApply} />);
    await userEvent.click(applyButton());
    expect(screen.getByText("Enter a code first.")).toBeVisible();
    expect(field()).toHaveFocus();
    await userEvent.type(field(), " SPRING {Enter}");
    expect(screen.getByText("SPRING is already applied.")).toBeVisible();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("keeps the case of the letters and drops pasted spaces", async () => {
    const onApply = vi.fn();
    render(<Cart defaultOpen onApply={onApply} />);
    await userEvent.click(field());
    await userEvent.paste("  Spr ing\t10 ");
    await userEvent.keyboard("{Enter}");
    expect(onApply).toHaveBeenCalledExactlyOnceWith("Spring10");
  });

  it("sends once for two presses, and keeps what was typed meanwhile", async () => {
    let answer = (_: CouponAnswer) => {};
    const onApply = vi.fn(
      () =>
        new Promise<CouponAnswer>((resolve) => {
          answer = resolve;
        }),
    );
    render(<Cart defaultCode="SPRING" onApply={onApply} />);
    field().focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(onApply).toHaveBeenCalledOnce();
    expect(applyButton()).toHaveAttribute("aria-busy", "true");
    await userEvent.type(field(), "2");
    await act(async () => answer(undefined));
    expect(field()).toHaveValue("SPRING2");
    expect(applyButton()).not.toHaveAttribute("aria-busy");
  });

  it("writes the saving with a minus, and says it once", async () => {
    render(<Cart defaultCode="SPRING" />);
    await userEvent.click(applyButton());
    const chip = await screen.findByRole("listitem");
    expect(chip).toHaveTextContent("SPRING10% off-€9.80");
    await waitFor(() =>
      expect(screen.getByText("SPRING applied, you save €9.80")).toBeInTheDocument(),
    );
  });

  it("removes a code and gives the focus to the field, or to the link", async () => {
    const { unmount } = render(<Cart defaultOpen initial={[{ code: "SPRING" }]} />);
    screen.getByRole("button", { name: "Remove code SPRING" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(field()).toHaveFocus();
    await waitFor(() => expect(screen.getByText("SPRING removed")).toBeInTheDocument());
    unmount();
    render(<Cart initial={[{ code: "SPRING" }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove code SPRING" }));
    expect(screen.getByRole("button", { name: "Add a discount code" })).toHaveFocus();
  });

  it("gives way to the list at the limit, and keeps the focus", async () => {
    const automatic = { code: "Two mugs", automatic: true };
    render(<Cart defaultCode="SPRING" maxCodes={1} initial={[automatic]} />);
    field().focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    expect(screen.getByRole("group", { name: "Discount code" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Remove code Two mugs" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Remove code SPRING" }));
    expect(field()).toHaveFocus();
  });

  it("leaves the focus where it is when a code is taken out elsewhere", async () => {
    const field = (codes: CouponCode[]) => (
      <>
        <CouponField maxCodes={1} currency="EUR" codes={codes} onApply={() => {}} />
        <button type="button">Elsewhere</button>
      </>
    );
    const { rerender } = render(field([]));
    await userEvent.click(screen.getByRole("button", { name: "Add a discount code" }));
    rerender(field([{ code: "SPRING" }]));
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    rerender(field([]));
    expect(screen.getByRole("textbox")).toBeVisible();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("claims nothing without onApply", async () => {
    render(<CouponField defaultCode="SPRING" currency="EUR" />);
    await userEvent.click(applyButton());
    expect(field()).toHaveValue("SPRING");
  });

  it("says the saving that a code has now, not that of when it didn't count", async () => {
    vi.useFakeTimers();
    const cart = (code: CouponCode) => (
      <CouponField
        defaultCode="SPRING"
        currency="EUR"
        locale="en-IE"
        codes={[code]}
        onApply={() => {}}
      />
    );
    const { rerender } = render(
      cart({ code: "SPRING", saving: "9.80", error: "Needs goods for €50." }),
    );
    await act(async () => fireEvent.click(applyButton()));
    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByText(/you save/)).toBeNull();
    rerender(cart({ code: "SPRING", saving: "12.00" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("SPRING applied, you save €12.00")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("can be controlled, and disabled", async () => {
    const onApply = vi.fn();
    const props = { onApply, codes: [{ code: "SPRING" }], onRemove: () => {} };
    const { rerender } = render(<CouponField {...props} open pending defaultCode="A" />);
    expect(applyButton()).toHaveAttribute("aria-disabled", "true");
    fireEvent.keyDown(field(), { key: "Enter" });
    rerender(<CouponField {...props} open pending={false} disabled error="No." />);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(field()).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("No.");
    expect(screen.getByRole("button", { name: "Remove code SPRING" })).toBeDisabled();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("passes on props and its ref, and takes other words", () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <CouponField ref={ref} id="codes" className="mt-4" labels={{ open: "Code einlösen" }} />,
    );
    expect(ref.current).toHaveAttribute("id", "codes");
    expect(ref.current).toHaveClass("mt-4", "relative");
    expect(screen.getByRole("button", { name: "Code einlösen" })).toBeVisible();
  });
});

describe("CouponFieldChip", () => {
  it("says why a code doesn't count any more, and shows no saving", () => {
    render(
      <CouponFieldChip
        code="SPRING"
        saving="9.80"
        currency="EUR"
        locale="en-IE"
        error="Needs goods for €50."
        onRemove={() => {}}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Needs goods for €50.");
    expect(screen.queryByText(/9\.80/)).toBeNull();
    expect(screen.getByRole("button")).toHaveAccessibleDescription(/Needs goods for €50\./);
  });

  it("writes one minus for a saving that has one", () => {
    render(<CouponFieldChip code="SPRING" saving="-9.80" currency="EUR" locale="en-IE" />);
    expect(screen.getByText("-€9.80")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
