import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ReviewForm,
  ReviewFormAspect,
  ReviewFormPhotos,
  type ReviewFormProps,
  ReviewFormRating,
  ReviewFormSubmit,
  ReviewFormText,
  type ReviewFormValue,
} from "./review-form.js";

const star = (name: string) => screen.getByRole("radio", { name });
const text = () => screen.getByRole("textbox", { name: /^Your review/ });
const send = () => userEvent.click(screen.getByRole("button", { name: "Send review" }));
/** What is wrong with the whole. The button has an empty region of its own. */
const problem = () => document.querySelector("[data-slot=alert][role=alert]");
const nothing: ReviewFormValue = { rating: 0, title: "", text: "", aspects: {}, photos: [] };
const picture = (name: string, type = "image/png", size = 10) =>
  new File([new Uint8Array(size)], name, { type });

/** A form that sends to `onSubmit` and says that all went well. */
function draw(props: Partial<ReviewFormProps> = {}) {
  const onSubmit = vi.fn<NonNullable<ReviewFormProps["onSubmit"]>>(async () => {});
  const view = render(<ReviewForm onSubmit={onSubmit} {...props} />);
  return { onSubmit, sent: () => onSubmit.mock.calls.map(([review]) => review), ...view };
}

beforeEach(() => {
  localStorage.clear();
  // jsdom has no pictures.
  URL.createObjectURL = vi.fn(() => "blob:made");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

describe("ReviewForm", () => {
  it("asks for the stars only", async () => {
    const { sent } = draw();
    expect(screen.queryByRole("textbox")).toBeNull();
    await send();
    expect(await screen.findByText("Choose one to five stars.")).toBeVisible();
    expect(sent()).toEqual([]);
    expect(screen.getByRole("radiogroup", { name: "Your rating" })).toContainElement(
      document.activeElement as HTMLElement,
    );
    await userEvent.click(star("4 stars, Very good"));
    expect(screen.queryByText("Choose one to five stars.")).toBeNull();
    expect(text()).toBeVisible();
    await send();
    expect(sent()).toEqual([{ ...nothing, rating: 4 }]);
  });

  it("shows the word of a star under the mouse, and changes nothing", async () => {
    draw({ defaultValue: { rating: 2 } });
    const word = document.querySelector("[data-slot=review-form-score]");
    expect(word).toHaveTextContent("Fair");
    await userEvent.hover(star("5 stars, Great"));
    expect(word).toHaveTextContent("Great");
    expect(star("2 stars, Fair")).toBeChecked();
    await userEvent.unhover(star("5 stars, Great"));
    expect(word).toHaveTextContent("Fair");
  });

  it("keeps the stars when the same one is pressed twice", async () => {
    const { sent } = draw();
    await userEvent.dblClick(star("3 stars, Good"));
    expect(star("3 stars, Good")).toBeChecked();
    await send();
    expect(sent()[0]?.rating).toBe(3);
  });

  it("hands over all that was said", async () => {
    const onValueChange = vi.fn();
    const { onSubmit } = draw({
      onValueChange,
      children: (
        <>
          <ReviewFormRating />
          <ReviewFormAspect name="size" label="Size" low="Too small" high="Too large" />
          <ReviewFormAspect name="width" label="Width" />
          <ReviewFormText withTitle prompts={["How does it fit?"]} />
          <ReviewFormPhotos />
          <div>
            <ReviewFormSubmit>Send it</ReviewFormSubmit>
          </div>
        </>
      ),
    });
    await userEvent.click(star("5 stars, Great"));
    const size = screen.getByRole("radiogroup", { name: /^Size/ });
    await userEvent.click(size.querySelector("[data-value='3']") as HTMLElement);
    await userEvent.type(screen.getByRole("textbox", { name: /^Headline/ }), "Fits");
    expect(text()).toHaveAccessibleDescription(/How does it fit\?/);
    await userEvent.type(text(), " Warm and light. ");
    const photo = picture("coat.png");
    await userEvent.upload(
      document.querySelector("[data-slot=file-upload-picker]") as HTMLInputElement,
      photo,
    );
    // One button, and not one more of the form's own.
    expect(screen.queryByRole("button", { name: "Send review" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Send it" }));
    const review = {
      rating: 5,
      title: "Fits",
      text: "Warm and light.",
      aspects: { size: 3 },
      photos: [photo],
    };
    expect(onSubmit.mock.calls[0]?.[0]).toEqual(review);
    expect(onSubmit.mock.calls[0]?.[1].signal).toBeInstanceOf(AbortSignal);
    expect(onValueChange).toHaveBeenLastCalledWith(review);
  });

  it("refuses photos one by one, and keeps the others", async () => {
    const { sent } = draw({
      defaultValue: { rating: 4 },
      children: [
        <ReviewFormRating key="stars" />,
        <ReviewFormPhotos key="photos" max={3} maxSize={100} />,
      ],
    });
    const input = document.querySelector("[data-slot=file-upload-picker]") as HTMLInputElement;
    const good = picture("good.png");
    fireEvent.change(input, {
      target: {
        files: [picture("huge.png", "image/png", 200), good, picture("a.txt", "text/plain")],
      },
    });
    expect(await screen.findByText(/huge\.png is too large/)).toBeVisible();
    expect(screen.getByText(/a\.txt is not a type/)).toBeVisible();
    await send();
    expect(sent()[0]?.photos).toEqual([good]);
  });

  it("counts a character as people see it, and says so only when it is sent", async () => {
    const { sent } = draw({
      defaultValue: { rating: 4 },
      children: [
        <ReviewFormRating key="a" />,
        <ReviewFormText key="b" minLength={3} maxLength={4} />,
      ],
    });
    // Two, though JavaScript counts eleven for the family alone.
    fireEvent.change(text(), { target: { value: "👨‍👩‍👧‍👦👍🏽" } });
    expect(text()).toBeValid();
    await send();
    expect(text()).toBeInvalid();
    expect(text()).toHaveFocus();
    expect(sent()).toEqual([]);
    fireEvent.change(text(), { target: { value: "👨‍👩‍👧‍👦👍🏽👨‍👩‍👧‍👦👍🏽👍🏽" } });
    expect(await screen.findByText("This is too long. Shorten it to send it.")).toBeVisible();
    fireEvent.change(text(), { target: { value: "" } });
    await send();
    expect(sent()).toHaveLength(1);
  });

  it("sends once on two presses", async () => {
    let arrive = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((done) => (arrive = done)));
    draw({ onSubmit, defaultValue: { rating: 4 } });
    const button = screen.getByRole("button", { name: "Send review" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => arrive());
    expect(screen.getByRole("heading", { name: "Thank you for your review" })).toBeVisible();
  });

  it("keeps everything after a failed sending, and says what to do", async () => {
    const onError = vi.fn();
    const onSubmit = vi
      .fn<NonNullable<ReviewFormProps["onSubmit"]>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ errors: { text: "Leave out the phone number." } })
      .mockResolvedValueOnce(undefined);
    draw({ onSubmit, onError });
    await userEvent.click(star("2 stars, Fair"));
    await userEvent.type(text(), "It broke. Call 555.");
    await send();
    await waitFor(() => expect(problem()).toHaveTextContent("Your review wasn't sent."));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(star("2 stars, Fair")).toBeChecked();
    expect(text()).toHaveValue("It broke. Call 555.");
    await send();
    expect(await screen.findByText("Leave out the phone number.")).toBeVisible();
    expect(problem()).toBeNull();
    await userEvent.clear(text());
    await send();
    expect(await screen.findByRole("heading", { name: "Thank you for your review" })).toBeVisible();
  });

  it("gives way to the answer, whose title takes the focus", async () => {
    draw({
      defaultValue: { rating: 5 },
      moderated: true,
      headingLevel: 3,
      thanks: <a href="/reviews">All reviews</a>,
    });
    await send();
    const title = await screen.findByRole("heading", {
      level: 3,
      name: "Thank you for your review",
    });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByText("We read each review before it is shown.")).toBeVisible();
    expect(screen.getByRole("link", { name: "All reviews" })).toBeVisible();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("has a draft back, and forgets it once it was sent", async () => {
    const { unmount } = draw({ draftKey: "coat" });
    await userEvent.click(star("4 stars, Very good"));
    await userEvent.type(text(), "Warm");
    // The form is left before the half second is over.
    unmount();
    const second = draw({ draftKey: "coat" });
    expect(await screen.findByText("Your draft is back.")).toBeVisible();
    expect(star("4 stars, Very good")).toBeChecked();
    expect(text()).toHaveValue("Warm");
    await send();
    await screen.findByRole("heading");
    second.unmount();
    draw({ draftKey: "coat" });
    expect(star("4 stars, Very good")).not.toBeChecked();
    expect(screen.queryByText("Your draft is back.")).toBeNull();
  });

  it("begins afresh when the draft isn't wanted", async () => {
    const { unmount } = draw({ draftKey: "coat" });
    await userEvent.click(star("4 stars, Very good"));
    unmount();
    draw({ draftKey: "coat" });
    await userEvent.click(await screen.findByRole("button", { name: "Start again" }));
    expect(star("4 stars, Very good")).not.toBeChecked();
    expect(star("1 star, Poor")).toHaveFocus();
    expect(localStorage).toHaveLength(0);
  });

  it("works where nothing may be stored", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("no", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("no", "SecurityError");
    });
    const { sent } = draw({ draftKey: "coat" });
    await userEvent.click(star("4 stars, Very good"));
    await userEvent.type(text(), "Warm");
    await send();
    expect(sent()).toEqual([{ ...nothing, rating: 4, text: "Warm" }]);
  });

  it("asks one question at a time, with a way back", async () => {
    const { sent } = draw({
      layout: "steps",
      children: (
        <>
          <ReviewFormRating />
          <ReviewFormAspect name="size" label="Size" required />
          <ReviewFormText />
          <ReviewFormSubmit note="Your first name is shown." />
        </>
      ),
    });
    const next = () => userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("group", { name: "Question 1 of 3" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await next();
    expect(await screen.findByText("Choose one to five stars.")).toBeVisible();
    await userEvent.click(star("5 stars, Great"));
    await next();
    expect(screen.getByRole("group", { name: "Question 2 of 3" })).toHaveFocus();
    expect(screen.queryByRole("radio", { name: "5 stars, Great" })).toBeNull();
    await next();
    expect(await screen.findByText("Choose an answer.")).toBeVisible();
    await userEvent.click(screen.getByRole("radio", { name: /^4/ }));
    await next();
    await userEvent.type(text(), "Warm");
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("radio", { name: /^4/ })).toBeChecked();
    await next();
    expect(text()).toHaveValue("Warm");
    expect(screen.getByText("Your first name is shown.")).toBeVisible();
    expect(sent()).toEqual([]);
    await send();
    expect(sent()).toEqual([{ ...nothing, rating: 5, text: "Warm", aspects: { size: 4 } }]);
  });

  it("goes back to its beginning when the form is reset", async () => {
    draw({
      defaultValue: { rating: 3, text: "Old" },
      children: [
        <ReviewFormRating key="a" />,
        <ReviewFormText key="b" />,
        <button key="c" type="reset">
          Reset
        </button>,
      ],
    });
    await userEvent.click(star("1 star, Poor"));
    await userEvent.type(text(), " and new");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(star("3 stars, Good")).toBeChecked());
    expect(text()).toHaveValue("Old");
  });

  it("shows where it stands when somebody else keeps that", () => {
    const { rerender } = draw({ status: "error", message: "You have reviewed this already." });
    expect(problem()).toHaveTextContent("You have reviewed this already.");
    rerender(<ReviewForm status="sent" />);
    expect(screen.getByRole("heading", { name: "Thank you for your review" })).not.toHaveFocus();
  });

  it("is there from the server, with all questions if they aren't to wait", () => {
    const html = renderToString(<ReviewForm product={{ name: "Coat" }} />);
    expect(html).toContain('aria-label="Review of Coat"');
    expect(html).not.toContain("<textarea");
    expect(renderToString(<ReviewForm reveal={false} />)).toContain("<textarea");
  });
});
