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
  it("opens the section of the form's first invalid field only", async () => {
    const heard = vi.fn();
    render(<Sections onInvalidCapture={heard} />);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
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

  it("stays closed when a script asks with checkValidity()", async () => {
    render(<Sections />);
    const panel = screen.getByLabelText("Postcode").closest("[data-slot=accordion-content]");
    expect(form().checkValidity()).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(panel).toHaveAttribute("hidden", "until-found");
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves a marked field alone when nothing was sent, and the focus with a person who moved on", async () => {
    const { rerender } = render(<Sections />);
    rerender(<Sections marked />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(section("Postcode")).toHaveAttribute("aria-expanded", "false");
    fireEvent.submit(form());
    act(() => screen.getByLabelText("Note").focus());
    await waitFor(() => expect(section("Postcode")).toHaveAttribute("aria-expanded", "true"));
    expect(screen.getByLabelText("Note")).toHaveFocus();
  });

  // A usual way to test that a click outside closes something.
  it("lets a click on the document itself pass", () => {
    const failed = vi.fn((event: ErrorEvent) => event.preventDefault());
    window.addEventListener("error", failed);
    render(<Sections />);
    fireEvent.click(document);
    window.removeEventListener("error", failed);
    expect(failed).not.toHaveBeenCalled();
  });

  it("stops listening when the section goes", () => {
    const removed = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(<Sections />);
    unmount();
    expect(removed.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(["click", "invalid", "submit", "focusin", "pointerdown", "input"]),
    );
    removed.mockRestore();
  });
});
