import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Rating, RatingDisplay } from "./rating.js";

const radio = (name: string) => screen.getByRole("radio", { name });
const chosen = () =>
  screen
    .getAllByRole("radio")
    .filter((each) => each.getAttribute("aria-checked") === "true")
    .map((each) => each.getAttribute("aria-label"));

/** How far each star is filled, in percent. */
const filled = (container: Element) =>
  [...container.querySelectorAll("[data-slot=rating-icon]")].map((star) => {
    const full = star.querySelector<HTMLElement>("[data-slot=rating-full]");
    return full ? Math.round(Number.parseFloat(full.style.width)) : 0;
  });

describe("Rating", () => {
  it("has a radio for each star and one for none", async () => {
    const { container } = render(<Rating aria-label="Rate it" />);
    expect(screen.getAllByRole("radio").map((each) => each.getAttribute("aria-label"))).toEqual([
      "No rating",
      "1 star",
      "2 stars",
      "3 stars",
      "4 stars",
      "5 stars",
    ]);
    expect(chosen()).toEqual(["No rating"]);
    await expectNoA11yViolations(container);
  });

  it("takes a press, and takes it back with another on the same star", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Rating aria-label="Rate it" onValueChange={onValueChange} />);
    await userEvent.click(radio("4 stars"));
    expect(chosen()).toEqual(["4 stars"]);
    expect(filled(container)).toEqual([100, 100, 100, 100, 0]);
    await userEvent.click(radio("4 stars"));
    expect(chosen()).toEqual(["No rating"]);
    // The mouse is still there, and yet the stars say what is chosen.
    expect(filled(container)).toEqual([0, 0, 0, 0, 0]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([4, 0]);
  });

  it("can't be taken back without clearable", async () => {
    render(<Rating aria-label="Rate it" clearable={false} />);
    expect(screen.queryByRole("radio", { name: "No rating" })).toBeNull();
    await userEvent.click(radio("4 stars"));
    await userEvent.click(radio("4 stars"));
    expect(chosen()).toEqual(["4 stars"]);
  });

  it("goes through every step with the keys, halves too, and to none", async () => {
    const onValueChange = vi.fn();
    render(<Rating aria-label="Rate it" max={2} step={0.5} onValueChange={onValueChange} />);
    await userEvent.tab();
    expect(radio("No rating")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight>4/}");
    expect(radio("2 stars")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft>4/}");
    expect(radio("No rating")).toHaveFocus();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      0.5, 1, 1.5, 2, 1.5, 1, 0.5, 0,
    ]);
    // Space on the chosen star leaves it.
    await userEvent.keyboard("{ArrowRight} ");
    expect(chosen()).toEqual(["0.5 stars"]);
  });

  it("shows what a mouse is over, until it leaves", async () => {
    const { container } = render(<Rating aria-label="Rate it" defaultValue={2} />);
    await userEvent.hover(radio("4 stars"));
    expect(filled(container)).toEqual([100, 100, 100, 100, 0]);
    expect(chosen()).toEqual(["2 stars"]);
    await userEvent.unhover(screen.getByRole("radiogroup"));
    fireEvent.pointerLeave(screen.getByRole("radiogroup"));
    expect(filled(container)).toEqual([100, 100, 0, 0, 0]);
  });

  it("shows nothing of the kind for a finger", async () => {
    const { container } = render(<Rating aria-label="Rate it" />);
    await userEvent.pointer({ keys: "[TouchA]", target: radio("3 stars") });
    expect(chosen()).toEqual(["3 stars"]);
    await userEvent.pointer({ keys: "[TouchA]", target: radio("3 stars") });
    expect(filled(container)).toEqual([0, 0, 0, 0, 0]);
  });

  it("is required until there is a rating, and 0 is none", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="stars">
          <FieldLabel>Your rating</FieldLabel>
          <Rating required />
          <FieldError match="valueMissing">Choose a number of stars.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const send = () => userEvent.click(screen.getByRole("button"));
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a number of stars.")).toBeVisible();
    await userEvent.click(radio("5 stars"));
    await userEvent.click(radio("5 stars"));
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.click(radio("5 stars"));
    await send();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ stars: 5 });
  });

  it("sends its rating, nothing for none, and goes back to its default on reset", async () => {
    const { container } = render(
      <form>
        <Rating aria-label="Rate it" name="stars" step={0.5} defaultValue={3.5} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([["stars", "3.5"]]);
    await userEvent.click(radio("3.5 stars"));
    expect([...new FormData(form)]).toEqual([]);
    await act(async () => form.reset());
    expect(chosen()).toEqual(["3.5 stars"]);
    expect([...new FormData(form)]).toEqual([["stars", "3.5"]]);
  });

  it("has the Field's name and description, and a press on the label chooses nothing", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Your rating</FieldLabel>
        <Rating labels={(value) => ["None", "Bad", "Fair", "Good"][value] ?? ""} max={3} />
        <FieldDescription>Everybody can see it.</FieldDescription>
      </Field>,
    );
    const group = screen.getByRole("radiogroup", { name: "Your rating" });
    expect(group).toHaveAccessibleDescription("Everybody can see it.");
    await userEvent.click(screen.getByText("Your rating"));
    expect(chosen()).toEqual(["None"]);
    expect(radio("Good")).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("changes nothing while disabled or read-only, and doesn't follow the mouse", async () => {
    const onValueChange = vi.fn();
    const props = { "aria-label": "Rate it", defaultValue: 2, onValueChange };
    const { container, rerender } = render(<Rating {...props} readOnly />);
    await userEvent.click(radio("4 stars"));
    await userEvent.click(radio("2 stars"));
    rerender(<Rating {...props} disabled />);
    await userEvent.click(radio("4 stars"));
    expect(filled(container)).toEqual([100, 100, 0, 0, 0]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps the rating that its owner gives", async () => {
    const onValueChange = vi.fn();
    render(<Rating aria-label="Rate it" value={2} onValueChange={onValueChange} />);
    await userEvent.click(radio("4 stars"));
    await userEvent.click(radio("2 stars"));
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([4, 0]);
    expect(chosen()).toEqual(["2 stars"]);
  });

  it("lights up only the chosen one of its own pictures", async () => {
    const { container } = render(
      <Rating
        aria-label="How was it?"
        icons={["sad", "fine", "glad"].map((name) => <svg key={name} />)}
        labels={(value) => ["No answer", "Bad", "Fine", "Good"][value] ?? ""}
      />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    await userEvent.click(radio("Good"));
    const lit = [...container.querySelectorAll("[data-slot=rating-icon]")].map((each) =>
      each.className.includes("bg-(--rating-fill)"),
    );
    expect(lit).toEqual([false, false, true]);
  });

  it("lets the chosen star jump once, but not with reduced motion", async () => {
    const jumps = recordAnimate();
    render(<Rating aria-label="Rate it" />);
    await userEvent.click(radio("2 stars"));
    expect(jumps).toHaveLength(1);
    act(() => setReducedMotion(true));
    await userEvent.click(radio("3 stars"));
    expect(jumps).toHaveLength(1);
  });

  it("gives its owner the element and the last word on classes", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Rating ref={ref} aria-label="Rate it" className="w-full" />);
    expect(ref.current).toHaveAttribute("data-slot", "rating");
    expect(ref.current).toHaveClass("w-full");
    expect(ref.current).not.toHaveClass("w-fit");
  });
});

describe("RatingDisplay", () => {
  it("cuts the star where the average is", () => {
    const { container, rerender } = render(<RatingDisplay value={4.3} />);
    expect(filled(container)).toEqual([100, 100, 100, 100, 30]);
    rerender(<RatingDisplay value={4.26} precision={0.5} />);
    expect(filled(container)).toEqual([100, 100, 100, 100, 50]);
    rerender(<RatingDisplay value={9} max={3} />);
    expect(filled(container)).toEqual([100, 100, 100]);
    rerender(<RatingDisplay value={Number.NaN} max={3} />);
    expect(filled(container)).toEqual([0, 0, 0]);
  });

  it("is one picture that says it all", async () => {
    const { container } = render(
      <>
        <RatingDisplay value={4.3} count={1280} showValue locale="de-DE" />
        <RatingDisplay value={4} count={1} showValue locale="en-US" />
        <RatingDisplay value={4} aria-label="4 von 5 Sternen" />
      </>,
    );
    const [first, second, third] = screen.getAllByRole("img");
    expect(first).toHaveAccessibleName("4,3 of 5 stars, 1.280 reviews");
    expect(first).toHaveTextContent("4,3(1.280)");
    expect(second).toHaveAccessibleName("4 of 5 stars, 1 review");
    expect(second).toHaveTextContent("4.0(1)");
    expect(third).toHaveAccessibleName("4 von 5 Sternen");
    await expectNoA11yViolations(container);
  });

  it("is complete in the server's markup", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<RatingDisplay value={2.5} count={12} />);
    expect(filled(page)).toEqual([100, 100, 50, 0, 0]);
    expect(page.firstElementChild).toHaveAttribute("aria-label", "2.5 of 5 stars, 12 reviews");
  });
});
