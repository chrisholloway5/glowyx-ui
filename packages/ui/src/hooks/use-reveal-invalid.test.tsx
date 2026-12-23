import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../components/ui/accordion.js";

const stay = (event: FormEvent) => event.preventDefault();

/** Two closed sections with a field each. Sending a form with `noValidate` marks its fields itself. */
function Sections({
  marked = false,
  onInvalidCapture,
}: {
  marked?: boolean;
  onInvalidCapture?: () => void;
}) {
  return (
    <form aria-label="Order" noValidate={marked} onSubmit={stay}>
      <Accordion>
        {["Postcode", "Card"].map((name) => (
          <AccordionItem key={name} value={name}>
            <AccordionTrigger>{`${name} section`}</AccordionTrigger>
            <AccordionContent onInvalidCapture={onInvalidCapture}>
              <input aria-label={name} required aria-invalid={marked} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <input aria-label="Note" />
      <button type="submit">Send</button>
    </form>
  );
}

const section = (name: string) => screen.getByRole("button", { name: `${name} section` });
const form = () => screen.getByRole<HTMLFormElement>("form", { name: "Order" });

// disclosure.spec.ts checks the focus and the browser's own validation, which jsdom doesn't have.
describe("useRevealInvalid", () => {
  it("opens the section of the form's first invalid field only", () => {
    const heard = vi.fn();
    render(<Sections onInvalidCapture={heard} />);
    act(() => void form().reportValidity());
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "true");
    expect(section("Card")).toHaveAttribute("aria-expanded", "false");
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("opens the section of the first field the form has marked, once it is sent", async () => {
    render(<Sections marked />);
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(screen.getByLabelText("Postcode")).toHaveFocus());
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "true");
    expect(section("Card")).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves a marked field alone when nothing was sent, or the person has moved on", async () => {
    const { rerender } = render(<Sections />);
    rerender(<Sections marked />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "false");
    fireEvent.submit(form());
    act(() => screen.getByLabelText("Note").focus());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByLabelText("Note")).toHaveFocus();
  });

  it("stops listening when the section goes", () => {
    const removed = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(<Sections />);
    unmount();
    expect(removed.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(["invalid", "submit", "focusin", "pointerdown"]),
    );
    removed.mockRestore();
  });
});
