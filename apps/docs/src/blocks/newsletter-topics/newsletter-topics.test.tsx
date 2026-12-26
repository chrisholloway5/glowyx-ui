// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NewsletterTopics } from "./newsletter-topics";
import * as data from "./newsletter-topics-data";

const { labels, letters } = data;
const managing = { email: "ines@example.com", chosen: ["sunday", "kitchen"] };

testSectionContract(NewsletterTopics, {
  looks: [{ chosen: ["harbour", "corrections"] }, managing],
  optional: { description: null, privacyHref: null },
  data,
  later: [
    labels.choose,
    labels.empty,
    labels.invalid,
    labels.failed,
    labels.wrong,
    labels.edit,
    labels.save,
    labels.saved,
    labels.stop,
    labels.stopped,
    labels.sample,
    ...letters.flatMap(({ besides }) => besides ?? []),
  ],
});

beforeEach(() => {
  // jsdom scrolls nothing.
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});
const box = (name: string) => screen.getByRole("checkbox", { name: new RegExp(`^${name}`) });
const ticked = () =>
  screen
    .getAllByRole("checkbox")
    .filter((one) => one.getAttribute("aria-checked") === "true")
    .map((one) => one.closest("[data-slot=choice-card]")?.querySelector("span")?.textContent);
const sum = () => screen.getAllByRole("status")[0]?.textContent;
/** How many mails there are on each day of the four weeks. */
const month = (root: Element) =>
  Array.from(root.querySelectorAll("[data-mails]"), (day) =>
    Number(day.getAttribute("data-mails")),
  );

describe("NewsletterTopics", () => {
  it("has nothing ticked beforehand, and how often each comes in its name", () => {
    render(<NewsletterTopics />);
    expect(ticked()).toEqual([]);
    expect(sum()).toBe(labels.nothing);
    expect(screen.getByRole("group", { name: labels.legend })).toBeTruthy();
    expect(box("Kitchen").getAttribute("aria-labelledby")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /^Kitchen, ?Every Thursday$/ })).toBeTruthy();
  });

  it("works the sum and the month out from what is chosen", () => {
    const { container } = render(<NewsletterTopics />);
    fireEvent.click(box("The Sunday letter"));
    expect(sum()).toBe("1 letter, 1 mail in four weeks.");
    fireEvent.click(box("Kitchen"));
    fireEvent.click(box("Harbour news"));
    expect(sum()).toBe("3 letters, 25 mails in four weeks.");
    const days = month(container);
    expect(days).toHaveLength(28);
    expect(days.reduce((all, one) => all + one)).toBe(25);
    // Monday to Sunday of the first week: Thursday has two.
    expect(days.slice(0, 7)).toEqual([1, 1, 1, 2, 1, 0, 1]);
    fireEvent.click(box("Corrections"));
    expect(sum()).toBe("4 letters, 25 mails in four weeks, and one more whenever we were wrong.");
  });

  it("says of a letter without a day that it has none", () => {
    render(<NewsletterTopics chosen={["corrections"]} />);
    expect(sum()).toBe("1 letter, on no fixed day, and one more whenever we were wrong.");
  });

  it("takes what the address asks for, and nothing that is closed or unknown", async () => {
    history.replaceState(null, "", "/?letter=kitchen,puzzles,harbour,nonsense");
    const some = letters.map((letter) =>
      letter.id === "puzzles" ? { ...letter, closed: "Back in autumn." } : letter,
    );
    render(<NewsletterTopics letters={some} />);
    await waitFor(() => expect(sum()).toBe("2 letters, 24 mails in four weeks."));
    expect(box("Puzzles").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText("Back in autumn.")).toBeTruthy();
  });

  it("leads to the letters for a press with nothing chosen, and never to the address", async () => {
    render(<NewsletterTopics />);
    fireEvent.click(screen.getByRole("button", { name: labels.subscribe }));
    expect(screen.getByText(labels.choose).getAttribute("role")).toBe("alert");
    expect(document.activeElement).toBe(box("The Sunday letter"));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(screen.queryByText(labels.empty)).toBeNull();
    fireEvent.click(box("Kitchen"));
    expect(screen.queryByText(labels.choose)).toBeNull();
  });

  it("asks anew once somebody changes the choice after signing up", async () => {
    render(<NewsletterTopics chosen={["kitchen"]} />);
    fireEvent.change(screen.getByRole("textbox", { name: labels.email }), {
      target: { value: "ines@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: labels.subscribe }));
    await screen.findByText(labels.sample, undefined, { timeout: 4000 });
    fireEvent.click(box("Puzzles"));
    expect(await screen.findByRole("textbox", { name: labels.email })).toBeTruthy();
    expect(screen.queryByText(labels.sample)).toBeNull();
  });

  it("changes the letters of somebody it knows, and stops all of them with one press", async () => {
    render(<NewsletterTopics {...managing} />);
    expect(ticked()).toHaveLength(2);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("ines@example.com")).toBeTruthy();
    const said = () => screen.getAllByRole("status").at(-1) as HTMLElement;
    fireEvent.click(screen.getByRole("button", { name: labels.save }));
    await within(said()).findByText(new RegExp(labels.saved), undefined, { timeout: 4000 });
    fireEvent.click(screen.getByRole("button", { name: labels.stop }));
    await within(said()).findByText(new RegExp(labels.stopped), undefined, { timeout: 4000 });
    expect(ticked()).toEqual([]);
    expect(said().textContent).toContain(labels.sample);
  });
});
