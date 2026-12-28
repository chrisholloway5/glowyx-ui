// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { SignupFormValues } from "glowyx-ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NewsletterTopics } from "./newsletter-topics";
import { NewsletterTopicsChoice } from "./newsletter-topics-choice";
import * as data from "./newsletter-topics-data";

const { labels, letters } = data;
/** The choice alone, with what the section hands on when it is given nothing. */
const bare = {
  letters: undefined,
  chosen: undefined,
  email: undefined,
  privacyHref: undefined,
  action: undefined,
  labels: undefined,
  locale: "en-GB",
  note: null,
};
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
    labels.notSaved,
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
    expect(sum()).toBe("1 letter, 1 email in four weeks.");
    fireEvent.click(box("Kitchen"));
    fireEvent.click(box("Harbour news"));
    expect(sum()).toBe("3 letters, 25 emails in four weeks.");
    const days = month(container);
    expect(days).toHaveLength(28);
    expect(days.reduce((all, one) => all + one)).toBe(25);
    // Monday to Sunday of the first week: Thursday has two.
    expect(days.slice(0, 7)).toEqual([1, 1, 1, 2, 1, 0, 1]);
    fireEvent.click(box("Corrections"));
    expect(sum()).toBe("4 letters, 25 emails in four weeks, and one whenever we were wrong.");
  });

  it("says of a letter without a day that it has none", () => {
    render(<NewsletterTopics chosen={["corrections"]} />);
    expect(sum()).toBe("1 letter: one whenever we were wrong.");
    cleanup();
    const some = letters.map(({ besides: _, ...letter }) => ({ ...letter, days: [] }));
    render(<NewsletterTopics letters={some} chosen={["sunday", "kitchen"]} />);
    expect(sum()).toBe("2 letters, on no fixed day.");
  });

  it("takes what the address asks for, and nothing that is closed or unknown", async () => {
    history.replaceState(null, "", "/?letter=kitchen,puzzles,harbour,nonsense");
    const some = letters.map((letter) =>
      letter.id === "puzzles" ? { ...letter, closed: "Back in autumn." } : letter,
    );
    render(<NewsletterTopics letters={some} />);
    await waitFor(() => expect(sum()).toBe("2 letters, 24 emails in four weeks."));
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
    const field = await screen.findByRole("textbox", { name: labels.email });
    // Nobody types it twice for a second thought.
    expect((field as HTMLInputElement).value).toBe("ines@example.com");
    expect(screen.queryByText(labels.sample)).toBeNull();
  });

  it("doesn't take the answer to the choice before for one to this", async () => {
    let answer = (_: { confirm: boolean }) => {};
    const subscribe = vi.fn(
      (_: SignupFormValues) => new Promise<{ confirm: boolean }>((done) => (answer = done)),
    );
    render(<NewsletterTopicsChoice {...bare} chosen={["kitchen"]} onSubscribe={subscribe} />);
    const field = () => screen.getByRole("textbox", { name: labels.email }) as HTMLInputElement;
    const press = () => fireEvent.click(screen.getByRole("button", { name: labels.subscribe }));
    fireEvent.change(field(), { target: { value: "ines@example.com" } });
    press();
    await waitFor(() => expect(subscribe).toHaveBeenCalledTimes(1));
    fireEvent.click(box("Puzzles"));
    await act(async () => answer({ confirm: true }));
    expect(screen.queryByText(labels.sample)).toBeNull();
    expect(field().value).toBe("ines@example.com");
    press();
    await waitFor(() => expect(subscribe).toHaveBeenCalledTimes(2));
    expect(subscribe.mock.lastCall?.[0]).toEqual({
      email: "ines@example.com",
      topics: ["kitchen", "puzzles"],
    });
    await act(async () => answer({ confirm: true }));
    expect(screen.getByText(labels.sample)).toBeTruthy();
  });

  it("lets somebody take away a letter that is closed by now, and nobody choose it", () => {
    const some = letters.map((letter) =>
      letter.id === "puzzles" ? { ...letter, closed: "Back in autumn." } : letter,
    );
    const { unmount } = render(
      <NewsletterTopics letters={some} email="ines@example.com" chosen={["puzzles", "kitchen"]} />,
    );
    fireEvent.click(box("Puzzles"));
    expect(ticked()).toHaveLength(1);
    fireEvent.click(box("Puzzles"));
    expect(ticked()).toHaveLength(2);
    unmount();
    render(<NewsletterTopics letters={some} email="ines@example.com" chosen={["kitchen"]} />);
    fireEvent.click(box("Puzzles"));
    expect(ticked()).toHaveLength(1);
  });

  it("says that a change wasn't saved, and keeps it for a second try", async () => {
    const told = vi.spyOn(console, "error").mockImplementation(() => {});
    const save = vi.fn(async (_: readonly string[]) => {});
    save.mockRejectedValue(new Error("offline"));
    render(<NewsletterTopicsChoice {...bare} {...managing} onSave={save} />);
    fireEvent.click(box("Puzzles"));
    fireEvent.click(screen.getByRole("button", { name: labels.save }));
    expect((await screen.findByText(labels.notSaved)).getAttribute("role")).toBe("alert");
    expect(ticked()).toHaveLength(3);
    // Nothing has been stopped as long as the server hasn't said so.
    fireEvent.click(screen.getByRole("button", { name: labels.stop }));
    expect(save).toHaveBeenLastCalledWith([]);
    expect(await screen.findByText(labels.notSaved)).toBeTruthy();
    expect(ticked()).toHaveLength(3);
    save.mockResolvedValue();
    fireEvent.click(screen.getByRole("button", { name: labels.stop }));
    await waitFor(() => expect(ticked()).toEqual([]));
    expect(screen.queryByText(labels.notSaved)).toBeNull();
    expect(told).toHaveBeenCalledTimes(2);
    told.mockRestore();
  });

  it("calls nothing saved that was changed while the request ran", async () => {
    let finish = () => {};
    const save = vi.fn(() => new Promise<void>((done) => (finish = done)));
    render(<NewsletterTopicsChoice {...bare} {...managing} onSave={save} />);
    const press = () => fireEvent.click(screen.getByRole("button", { name: labels.save }));
    press();
    press();
    expect(save).toHaveBeenCalledTimes(1);
    fireEvent.click(box("Puzzles"));
    await act(async () => finish());
    expect(screen.queryByText(new RegExp(labels.saved))).toBeNull();
    press();
    expect(save).toHaveBeenLastCalledWith(["sunday", "kitchen", "puzzles"]);
    await act(async () => finish());
    expect(screen.getByText(new RegExp(labels.saved))).toBeTruthy();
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
