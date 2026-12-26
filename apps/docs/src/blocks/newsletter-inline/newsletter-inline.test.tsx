// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NewsletterInline } from "./newsletter-inline";
import * as data from "./newsletter-inline-data";

const { labels } = data;

testSectionContract(NewsletterInline, {
  looks: [{ look: "panel" }, { look: "centered" }, { consent: "Send me the letter." }],
  optional: {
    description: null,
    rhythm: { often: "Every Thursday" },
    last: null,
    privacyHref: null,
  },
  data,
  later: [
    labels.empty,
    labels.invalid,
    labels.failed,
    labels.sample,
    labels.wrong,
    labels.edit,
    labels.consent,
  ],
});

afterEach(cleanup);
const field = () => screen.getByRole("textbox", { name: labels.email });
const press = () => fireEvent.click(screen.getByRole("button", { name: labels.subscribe }));

describe("NewsletterInline", () => {
  it("tells the day of the next one as one date, and shows it as three words", () => {
    const { container } = render(<NewsletterInline />);
    const time = container.querySelector("time");
    expect(time?.dateTime).toBe("2026-07-05");
    expect(time?.textContent).toMatch(/^Sunday,? 5 July 2026$/);
    const drawn = time?.closest("p")?.querySelectorAll("[aria-hidden=true]") ?? [];
    expect(Array.from(drawn, (word) => word.textContent)).toEqual(["Sunday", "5", "July"]);
  });

  it("has no leaf without a day", () => {
    const { container } = render(<NewsletterInline rhythm={{ often: "Every Thursday" }} />);
    expect(container.querySelector("time")).toBeNull();
    expect(screen.getByText("Every Thursday")).toBeTruthy();
  });

  it("ties the note to the field", () => {
    render(<NewsletterInline />);
    const ids = field().getAttribute("aria-describedby")?.split(" ") ?? [];
    const words = ids.map((id) => document.getElementById(id)?.textContent).join(" ");
    expect(words).toContain(data.text.note);
  });

  it("can do without a note", () => {
    render(<NewsletterInline note={null} privacyHref={null} />);
    expect(screen.queryByText(data.text.note)).toBeNull();
    expect(field()).toBeTruthy();
  });

  it("says that it is a sample once it has answered", async () => {
    render(<NewsletterInline />);
    fireEvent.change(field(), { target: { value: "ines@example.com" } });
    press();
    const sample = await screen.findByText(labels.sample, undefined, { timeout: 4000 });
    expect(sample.parentElement?.textContent).toContain("ines@example.com");
    expect(screen.getByRole("button", { name: labels.edit })).toBeTruthy();
    expect(screen.getByRole("heading", { name: data.text.title })).toBeTruthy();
  });

  it("asks for the box that isn't ticked, and only with consent", async () => {
    render(<NewsletterInline consent="Send me the letter." />);
    fireEvent.change(field(), { target: { value: "ines@example.com" } });
    press();
    expect(await screen.findByText(labels.consent)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Send me the letter." })).toBeTruthy();
  });
});
