import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  LoadingOverlay,
  LoadingOverlayIndicator,
  type LoadingOverlayProps,
} from "./loading-overlay.js";

function Form({
  showField = true,
  ...props
}: { showField?: boolean } & Partial<LoadingOverlayProps>) {
  return (
    <>
      <button type="button">Outside</button>
      <LoadingOverlay loading={false} data-testid="overlay" {...props}>
        {showField && <input aria-label="Name" />}
        <button type="button" disabled={props.loading}>
          Save
        </button>
      </LoadingOverlay>
    </>
  );
}

const overlay = () => screen.getByTestId("overlay");
const slot = (name: string) => overlay().querySelector(`[data-slot=loading-overlay-${name}]`);
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const spoken = () => overlay().querySelector("[data-slot=announcer]")?.textContent;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("LoadingOverlay", () => {
  it("takes the content out of use at once, and shows its veil a little later", () => {
    const { rerender } = render(<Form />);
    expect(slot("content")).not.toHaveAttribute("inert");
    expect(slot("content")).not.toHaveAttribute("aria-busy");
    expect(overlay()).not.toHaveAttribute("tabindex");
    rerender(<Form loading />);
    expect(slot("content")).toHaveAttribute("inert");
    expect(slot("content")).toHaveAttribute("aria-busy", "true");
    expect(slot("veil")).toBeNull();
    wait(199);
    expect(slot("veil")).toBeNull();
    wait(2);
    expect(slot("veil")).not.toBeNull();
    expect(slot("spinner")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows and says nothing when the answer takes 100 ms", () => {
    const { rerender } = render(<Form loading />);
    wait(100);
    rerender(<Form />);
    expect(slot("content")).not.toHaveAttribute("inert");
    wait(1000);
    expect(slot("veil")).toBeNull();
    expect(spoken()).toBe("");
  });

  it("stays for a moment once it shows, and the content waits with it", () => {
    const { rerender } = render(<Form loading />);
    wait(210);
    rerender(<Form />);
    expect(slot("veil")).not.toBeNull();
    expect(slot("content")).toHaveAttribute("inert");
    expect(slot("content")).not.toHaveAttribute("aria-busy");
    wait(400);
    expect(slot("veil")).toBeNull();
    expect(slot("content")).not.toHaveAttribute("inert");
  });

  it("keeps the focus, and gives it back to where it was", () => {
    const { rerender } = render(<Form />);
    act(() => screen.getByLabelText("Name").focus());
    rerender(<Form loading />);
    expect(overlay()).toHaveFocus();
    wait(300);
    rerender(<Form />);
    wait(400);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(overlay()).not.toHaveAttribute("tabindex");
  });

  it("gives it back to a button that was disabled for the time, too", () => {
    const { rerender } = render(<Form />);
    act(() => screen.getByRole("button", { name: "Save" }).focus());
    rerender(<Form loading />);
    expect(overlay()).toHaveFocus();
    rerender(<Form />);
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
  });

  it("takes the focus itself when what had it is gone", () => {
    const { rerender } = render(<Form />);
    act(() => screen.getByLabelText("Name").focus());
    rerender(<Form loading />);
    rerender(<Form showField={false} />);
    expect(overlay()).toHaveFocus();
  });

  it("leaves the focus with somebody who has moved on, or was never inside", () => {
    const { rerender } = render(<Form />);
    const outside = screen.getByRole("button", { name: "Outside" });
    act(() => screen.getByLabelText("Name").focus());
    rerender(<Form loading />);
    act(() => outside.focus());
    rerender(<Form />);
    expect(outside).toHaveFocus();
    rerender(<Form loading />);
    expect(outside).toHaveFocus();
    rerender(<Form />);
    expect(outside).toHaveFocus();
  });

  it("says once what it does, that it takes long, and that it is done", () => {
    const { rerender } = render(<Form loading label="Saving" slowAfter={3000} />);
    wait(200);
    wait(100);
    expect(spoken()).toBe("Saving");
    expect(slot("slow")).toBeNull();
    wait(2700);
    wait(100);
    expect(spoken()).toBe("This is taking longer than usual");
    expect(slot("slow")).toHaveTextContent("This is taking longer than usual");
    expect(slot("slow")).toHaveAttribute("aria-hidden", "true");
    wait(5000);
    expect(spoken()).toBe("");
    wait(20_000);
    expect(spoken()).toBe("");
    rerender(<Form label="Saving" doneLabel="Saved" />);
    wait(100);
    expect(spoken()).toBe("Saved");
    expect(slot("slow")).toBeNull();
  });

  it("never says that it takes long with null, and not after Infinity either", () => {
    const { unmount } = render(<Form loading slowLabel={null} slowAfter={300} />);
    wait(1000);
    expect(slot("slow")).toBeNull();
    unmount();
    render(<Form loading slowAfter={Number.POSITIVE_INFINITY} />);
    wait(1000);
    expect(slot("slow")).toBeNull();
  });

  it("holds a button that stops the work", async () => {
    const onCancel = vi.fn();
    const { rerender, container } = render(<Form />);
    act(() => screen.getByLabelText("Name").focus());
    const indicator = (
      <LoadingOverlayIndicator className="mine">
        Sending 3 files
        <Button onClick={onCancel}>Cancel</Button>
      </LoadingOverlayIndicator>
    );
    rerender(<Form loading indicator={indicator} />);
    wait(250);
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel.closest("[inert]")).toBeNull();
    expect(cancel.parentElement).toHaveClass("mine");
    act(() => cancel.focus());
    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledOnce();
    rerender(<Form indicator={indicator} />);
    wait(400);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("takes the focus back from a button of its own, also with block false", () => {
    const indicator = <button type="button">Cancel</button>;
    const { rerender } = render(<Form block={false} loading delay={0} indicator={indicator} />);
    act(() => screen.getByLabelText("Name").focus());
    act(() => screen.getByRole("button", { name: "Cancel" }).focus());
    rerender(<Form block={false} indicator={indicator} />);
    wait(400);
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("gives the focus to what opened a dialog that started the work", () => {
    const page = (open: boolean, loading: boolean) => (
      <LoadingOverlay loading={loading} data-testid="overlay">
        <button type="button">Delete</button>
        {open && createPortal(<button type="button">Yes</button>, document.body)}
      </LoadingOverlay>
    );
    const { rerender } = render(page(true, false));
    const opener = screen.getByRole("button", { name: "Delete" });
    act(() => opener.focus());
    act(() => screen.getByRole("button", { name: "Yes" }).focus());
    rerender(page(true, true));
    expect(screen.getByRole("button", { name: "Yes" })).toHaveFocus();
    rerender(page(false, true));
    expect(document.body).toHaveFocus();
    rerender(page(false, false));
    expect(opener).toHaveFocus();
  });

  it("leaves the content in use with block false", () => {
    const { rerender } = render(<Form block={false} />);
    act(() => screen.getByLabelText("Name").focus());
    rerender(<Form block={false} loading />);
    wait(250);
    expect(slot("content")).not.toHaveAttribute("inert");
    expect(slot("content")).toHaveAttribute("aria-busy", "true");
    expect(slot("veil")).toHaveClass("pointer-events-none");
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("draws only the outermost of two", () => {
    const both = (outer: boolean) => (
      <LoadingOverlay loading={outer} data-testid="overlay">
        <LoadingOverlay loading>
          <p>Text</p>
        </LoadingOverlay>
      </LoadingOverlay>
    );
    const { rerender } = render(both(false));
    wait(250);
    const veils = () => overlay().querySelectorAll("[data-slot=loading-overlay-veil]");
    expect(veils()).toHaveLength(1);
    expect(veils()[0]?.parentElement).not.toBe(overlay());
    rerender(both(true));
    wait(250);
    expect(veils()).toHaveLength(1);
    expect(veils()[0]?.parentElement).toBe(overlay());
  });

  it("shows its label, a bar, or covers the window", () => {
    const { rerender } = render(<Form loading delay={0} showLabel label="Saving" />);
    expect(slot("label")).toHaveTextContent("Saving");
    rerender(<Form loading indicator="bar" />);
    expect(slot("bar")).not.toBeNull();
    expect(slot("spinner")).toBeNull();
    rerender(<Form loading scope="page" variant="blur" />);
    expect(slot("veil")).toHaveClass("fixed", "backdrop-blur-[2px]");
  });

  it("takes another element, a class, a ref and handlers", () => {
    const ref = createRef<HTMLElement>();
    const onFocus = vi.fn();
    render(
      <LoadingOverlay
        ref={ref}
        loading={false}
        render={<section aria-label="Address" />}
        className="mine"
        onFocus={onFocus}
      >
        <input aria-label="Street" />
      </LoadingOverlay>,
    );
    expect(ref.current).toBe(screen.getByRole("region", { name: "Address" }));
    expect(ref.current).toHaveClass("mine");
    act(() => screen.getByLabelText("Street").focus());
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it("is blocked, without a veil, in the server's page", () => {
    vi.useRealTimers();
    const html = renderToString(<Form loading />);
    expect(html).toContain("inert");
    expect(html).not.toContain("loading-overlay-veil");
  });
});
