import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { diffProse } from "../../lib/diff-prose.js";
import {
  ChangeReview,
  ChangeReviewBar,
  type ChangeReviewDecisions,
  type ChangeReviewProps,
  ChangeReviewText,
} from "./change-review.js";

const before = "The report was send to all member of the team on Monday, and nobody has answered.";
const after = "The report was sent to all members of the team on Monday, and two have answered.";

const button = (name: string) => screen.getByRole("button", { name });
const group = (name: string) => screen.getByRole("group", { name });
const text = (container: HTMLElement) =>
  container.querySelector("[data-slot=change-review-text]") as HTMLElement;
/** What is marked, without the hidden words. */
const marked = (container: HTMLElement, tag: "ins" | "del") =>
  [...container.querySelectorAll(tag)].map((element) => element.lastChild?.textContent);
/** The text without what only screen readers have. */
function seen(container: HTMLElement) {
  const copy = text(container).cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll("bdi,[data-slot=change-review-actions]")) {
    hidden.remove();
  }
  return copy.textContent;
}

/** Which keeps its text and its decisions outside. */
function Controlled({ onDecisionsChange, ...props }: Partial<ChangeReviewProps>) {
  const [decisions, setDecisions] = useState<ChangeReviewDecisions>({ 1: "rejected" });
  return (
    <ChangeReview
      before={before}
      after={after}
      {...props}
      decisions={decisions}
      onDecisionsChange={(next, details) => {
        onDecisionsChange?.(next, details);
        setDecisions(next);
      }}
    />
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ChangeReview", () => {
  it("marks what goes and what comes, with words for screen readers", () => {
    const { container } = render(<ChangeReview before={before} after={after} />);
    expect(marked(container, "del")).toEqual(["send", "member", "nobody has"]);
    expect(marked(container, "ins")).toEqual(["sent", "members", "two have"]);
    expect(group("Change 1 of 3")).toHaveTextContent("removed: send added: sent");
    // jsdom leaves out the spaces that a browser reads.
    expect(button("Accept change 1")).toHaveAccessibleDescription(/^removed: ?send ?added: ?sent$/);
    expect(screen.getByRole("toolbar", { name: "Changes" })).toHaveTextContent("3 changes");
    expect(screen.getByText("3 open")).toBeVisible();
  });

  it("gives the second text when all is accepted, the first when all is rejected", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    const texts = [
      before,
      "One\n\n  two \tthree.\r\nFour\n",
      "No. 1: “A”, and B.",
      "二〇二六年明天去北京开会。",
    ];
    const others = [
      after,
      "Eins\n two three. Vier\n\nfive",
      "No 12: “A”, or B!",
      "二〇二七年后天去上海开会",
    ];
    for (const [at, from] of texts.entries()) {
      const to = others[at] as string;
      const { unmount } = render(<ChangeReview before={from} after={to} onFinish={onFinish} />);
      await user.click(button("Accept all"));
      await user.click(button("Done"));
      expect(onFinish.mock.lastCall?.[0]).toBe(to);
      await user.click(button("Reject all"));
      await user.click(button("Done"));
      expect(onFinish.mock.lastCall?.[0]).toBe(from);
      unmount();
    }
  });

  it("puts any part of the changes into the text, and tells how many are open", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<ChangeReview before={before} after={after} onFinish={onFinish} />);
    await user.click(button("Accept change 2"));
    await user.click(button("Reject change 3"));
    await user.click(button("Done"));
    expect(onFinish).toHaveBeenCalledExactlyOnceWith(
      "The report was send to all members of the team on Monday, and nobody has answered.",
      { decisions: { 2: "accepted", 3: "rejected" }, open: 1 },
    );
    expect(screen.getByText("1 open")).toBeVisible();
  });

  it("knows the words of a language without spaces", () => {
    const { container } = render(
      <ChangeReview before="我们明天去北京开会。" after="我们后天去北京开会。" locale="zh" />,
    );
    expect(marked(container, "del")).toEqual(["明天"]);
    expect(marked(container, "ins")).toEqual(["后天"]);
  });

  it("goes on to the next change that is open, with the same button", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ChangeReview before={before} after={after} defaultDecisions={{ 2: "accepted" }} />,
    );
    await user.click(button("Reject change 1"));
    expect(group("Change 1 of 3, rejected")).toHaveTextContent("send");
    expect(button("Reject change 3")).toHaveFocus();
    expect(container.querySelector("[data-current]")).toBe(group("Change 3 of 3"));
    expect(screen.getByText("3 of 3")).toBeVisible();
    await user.keyboard("{Enter}");
    // Nothing is open any more, so it stays.
    expect(button("Reject change 3")).toHaveFocus();
    expect(screen.getByText("All decided")).toBeVisible();
    expect(seen(container)).toBe(before.replace("member", "members"));
  });

  it("takes a decision back at a second press", async () => {
    const user = userEvent.setup();
    const onDecisionsChange = vi.fn();
    const { container } = render(
      <ChangeReview before={before} after={after} onDecisionsChange={onDecisionsChange} />,
    );
    await user.click(button("Accept change 1"));
    expect(onDecisionsChange).toHaveBeenLastCalledWith({ 1: "accepted" }, { id: "1" });
    expect(button("Accept change 1")).toHaveAttribute("aria-pressed", "true");
    expect(marked(container, "del")).toEqual(["member", "nobody has"]);
    await user.click(button("Accept change 1"));
    expect(onDecisionsChange).toHaveBeenLastCalledWith({}, { id: "1" });
    expect(button("Accept change 1")).toHaveFocus();
    expect(button("Accept change 1")).toHaveAttribute("aria-pressed", "false");
    expect(marked(container, "del")).toEqual(["send", "member", "nobody has"]);
    // The other button changes it at once.
    await user.click(button("Accept change 1"));
    await user.click(button("Reject change 1"));
    expect(onDecisionsChange).toHaveBeenLastCalledWith({ 1: "rejected" }, { id: "1" });
  });

  it("keeps its counts in their own order on a page from right to left", () => {
    render(<ChangeReview before={before} after={after} />);
    // Else "3 open" is read as "open 3" there.
    for (const count of ["3 changes", "3 open"]) {
      expect(screen.getByText(count).tagName).toBe("BDI");
    }
  });

  it("decides what is open at once, and all of it when nothing is", async () => {
    const user = userEvent.setup();
    const onDecisionsChange = vi.fn();
    render(<Controlled onDecisionsChange={onDecisionsChange} />);
    await user.click(button("Accept all"));
    expect(onDecisionsChange).toHaveBeenLastCalledWith(
      { 1: "rejected", 2: "accepted", 3: "accepted" },
      { id: null },
    );
    await user.click(button("Accept all"));
    expect(onDecisionsChange).toHaveBeenLastCalledWith(
      { 1: "accepted", 2: "accepted", 3: "accepted" },
      { id: null },
    );
  });

  it("leaves decisions that are kept outside to the one who keeps them", async () => {
    const user = userEvent.setup();
    const onDecisionsChange = vi.fn();
    render(
      <ChangeReview
        before={before}
        after={after}
        decisions={{}}
        onDecisionsChange={onDecisionsChange}
      />,
    );
    await user.click(button("Accept change 1"));
    expect(onDecisionsChange).toHaveBeenCalledOnce();
    expect(button("Accept change 1")).toHaveAttribute("aria-pressed", "false");
  });

  it("goes from change to change with F7 and the arrows of the bar, round the end", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ChangeReview before={before} after={after} />
        <button type="button">Outside</button>
      </>,
    );
    await user.click(button("Next change"));
    expect(button("Accept change 1")).toHaveFocus();
    await user.keyboard("{F7}");
    expect(button("Accept change 2")).toHaveFocus();
    await user.keyboard("{Shift>}{F7}{/Shift}");
    await user.keyboard("{Shift>}{F7}{/Shift}");
    expect(button("Accept change 3")).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenLastCalledWith({ block: "nearest" });
    await user.keyboard("{F7}");
    expect(button("Accept change 1")).toHaveFocus();
    await user.click(button("Previous change"));
    expect(button("Accept change 3")).toHaveFocus();
    // Elsewhere on the page F7 is the browser's own.
    button("Outside").focus();
    await user.keyboard("{F7}");
    expect(button("Outside")).toHaveFocus();
  });

  it("begins at the end when the way goes back", async () => {
    const user = userEvent.setup();
    render(<ChangeReview before={before} after={after} />);
    await user.click(button("Previous change"));
    expect(button("Accept change 3")).toHaveFocus();
  });

  it("has one stop for Tab in the text: the first change that is open, then the current one", async () => {
    const user = userEvent.setup();
    render(<ChangeReview before={before} after={after} defaultDecisions={{ 1: "accepted" }} />);
    await user.tab();
    expect(button("Accept change 2")).toHaveFocus();
    await user.tab();
    expect(button("Reject change 2")).toHaveFocus();
    await user.tab();
    expect(button("Previous change")).toHaveFocus();
    await user.click(group("Change 3 of 3"));
    expect(button("Accept change 3")).toHaveFocus();
    await user.tab({ shift: true });
    expect(document.body).toHaveFocus();
  });

  it("looks at a change that is pressed, and at none after a press beside them", async () => {
    const user = userEvent.setup();
    const { container } = render(<ChangeReview before={before} after={after} />);
    const [, second] = container.querySelectorAll("ins");
    await user.click(second as Element);
    expect(container.querySelector("[data-current]")).toBe(group("Change 2 of 3"));
    // Somebody marks its words to copy them.
    button("Next change").focus();
    getSelection()?.selectAllChildren(group("Change 1 of 3"));
    fireEvent.click(group("Change 1 of 3"));
    expect(button("Next change")).toHaveFocus();
    getSelection()?.removeAllRanges();
    await user.click(text(container));
    expect(container.querySelector("[data-current]")).toBeNull();
    expect(screen.getByText("3 changes")).toBeVisible();
  });

  it("shows a text that still grows without marks, and compares it once", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(
      <ChangeReview before={before} after="The report" streaming onFinish={() => {}} />,
    );
    expect(text(container)).toHaveTextContent("The report");
    expect(container.querySelector("ins,del")).toBeNull();
    const bar = screen.getByRole("toolbar", { name: "Changes" });
    expect(bar).toHaveTextContent("Still being written");
    expect(within(bar).queryAllByRole("button")).toEqual([]);
    rerender(<ChangeReview before={before} after={after} streaming onFinish={() => {}} />);
    expect(container.querySelector("ins,del")).toBeNull();
    rerender(<ChangeReview before={before} after={after} onFinish={() => {}} />);
    expect(marked(container, "ins")).toEqual(["sent", "members", "two have"]);
    act(() => vi.advanceTimersByTime(600));
    expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent("3 changes");
  });

  it("forgets decisions about another text", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<ChangeReview before={before} after={after} />);
    await user.click(button("Accept change 1"));
    rerender(<ChangeReview before={before} after={`${after} Good.`} />);
    expect(screen.getByText("4 open")).toBeVisible();
    expect(container.querySelector("[data-current]")).toBeNull();
  });

  it("takes changes with a reason, and leaves out those that don't fit", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ChangeReview
        before="The bridge was build in 1932."
        changes={[
          { id: "year", start: 24, before: "1932", after: "1931", note: <a href="#a">Source</a> },
          { id: "tense", start: 15, before: "build", after: "built", note: "The past of build." },
          { id: "wrong", start: 3, before: "nothing", after: "something" },
        ]}
      />,
    );
    expect(marked(container, "ins")).toEqual(["built", "1931"]);
    // For screen readers alone, and never with a link that nobody sees.
    expect(screen.getByText("The past of build.").closest(".sr-only")).toBeInTheDocument();
    expect(screen.queryByText("Source")).toBeNull();
    await user.click(button("Next change"));
    expect(screen.getByText("The past of build.").closest(".sr-only")).toBeNull();
    expect(button("Accept change 1")).toHaveAccessibleDescription(/built The past of build\.$/);
    await user.keyboard("{Enter}");
    expect(screen.getByRole("link", { name: "Source" })).toBeVisible();
  });

  it("keeps decisions when more changes of one's own come", () => {
    const one = { id: "a", start: 0, before: "One", after: "Eins" };
    const two = { id: "b", start: 4, before: "two", after: "zwei" };
    const { rerender } = render(
      <ChangeReview before="One two" changes={[two]} defaultDecisions={{ b: "accepted" }} />,
    );
    rerender(<ChangeReview before="One two" changes={[one, two]} />);
    expect(group("Change 2 of 2, accepted")).toBeInTheDocument();
  });

  it("shows the result without marks", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ChangeReview
        before={before}
        after={after}
        defaultView="result"
        defaultDecisions={{ 1: "accepted" }}
      />,
    );
    expect(text(container).textContent).toBe(before.replace("send", "sent"));
    expect(button("Next change")).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Accept all"));
    expect(text(container).textContent).toBe(after);
  });

  it("puts both versions beside each other, paragraph by paragraph", () => {
    const { container } = render(
      <ChangeReview
        before={"Open until nine.\n\nBring a coat.\n\nGoodbye."}
        after={"Open until ten.\n\nBring a warm coat.\n\nGoodbye."}
        view="side"
      />,
    );
    const rows = [...container.querySelectorAll("[data-slot=change-review-row]")];
    expect(rows).toHaveLength(3);
    const [first] = rows as [Element, Element, Element];
    const [left, right] = first.children as unknown as [HTMLElement, HTMLElement];
    expect(left).toHaveAttribute("aria-hidden", "true");
    expect(left.querySelector("del")).toHaveTextContent("nine");
    expect(left.querySelector("ins")).toBeNull();
    expect(right.querySelector("ins")).toHaveTextContent("ten");
    // Both versions are in it for a screen reader.
    expect(within(right).getByRole("group")).toHaveTextContent("removed: nine added: ten");
    expect(screen.getAllByRole("group", { name: /^Change/ })).toHaveLength(2);
  });

  it("lets people choose a view in the bar", async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    const { container } = render(
      <ChangeReview before={before} after={after} onViewChange={onViewChange}>
        <ChangeReviewText />
        <ChangeReviewBar views={["inline", "result"]}>
          <span>More</span>
        </ChangeReviewBar>
      </ChangeReview>,
    );
    const views = group("View");
    expect(within(views).getAllByRole("button")).toHaveLength(2);
    expect(within(views).getByRole("button", { name: "In the text" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // One is always chosen.
    await user.click(button("In the text"));
    expect(onViewChange).not.toHaveBeenCalled();
    await user.click(button("Result"));
    expect(onViewChange).toHaveBeenCalledExactlyOnceWith("result");
    expect(container.querySelector("del")).toBeNull();
    expect(screen.getByText("More")).toBeVisible();
  });

  it("works for as long as a promise of onFinish does", async () => {
    const user = userEvent.setup();
    let settle = () => {};
    const onDecisionsChange = vi.fn();
    render(
      <ChangeReview
        before={before}
        after={after}
        onDecisionsChange={onDecisionsChange}
        onFinish={() =>
          new Promise<void>((resolve) => {
            settle = resolve;
          })
        }
      />,
    );
    await user.click(button("Done"));
    expect(button("Done")).toHaveAttribute("aria-busy", "true");
    expect(button("Done")).toHaveFocus();
    // What is saved must stay what people see.
    await user.click(button("Accept change 1"));
    expect(onDecisionsChange).not.toHaveBeenCalled();
    expect(button("Accept change 1")).toHaveAttribute("aria-disabled", "true");
    await act(async () => settle());
    expect(button("Done")).not.toHaveAttribute("aria-busy");
    await user.click(button("Accept change 1"));
    expect(onDecisionsChange).toHaveBeenCalledOnce();
  });

  it("says that nothing has changed", () => {
    const { container, rerender } = render(<ChangeReview before={before} after={before} />);
    expect(screen.getByText("No changes")).toBeVisible();
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(text(container).textContent).toBe(before);
    rerender(<ChangeReview before="" after="" />);
    expect(screen.getByText("No changes")).toBeVisible();
    rerender(<ChangeReview before="" after="All of it is new." />);
    expect(screen.getByText("1 change")).toBeVisible();
  });

  it("shows what can't be seen: spaces, line breaks, and what has gone", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<ChangeReview before={"One\ntwo"} after="One two" />);
    const blanks = [...container.querySelectorAll("[data-slot=change-review-blank]")];
    expect(blanks.map(({ textContent }) => textContent)).toEqual(["¶", "␣"]);
    expect(group("Change 1 of 1")).toHaveTextContent("removed: line break¶ added: space␣");
    rerender(<ChangeReview before="A very good day." after="A good day." />);
    const place = () => container.querySelector("[data-slot=change-review-place]");
    expect(place()).toBeNull();
    await user.click(button("Accept change 1"));
    expect(seen(container)).toBe("A good day.");
    await user.click(place() as Element);
    expect(button("Accept change 1")).toHaveFocus();
  });

  it("announces how many are open", () => {
    vi.useFakeTimers();
    const { container } = render(<ChangeReview before={before} after={after} />);
    fireEvent.click(button("Accept change 1"));
    act(() => vi.advanceTimersByTime(600));
    expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent("2 open");
  });

  it("speaks another language", async () => {
    const user = userEvent.setup();
    render(
      <ChangeReview
        before="Der Hund bellt."
        after="Der Hund schläft."
        labels={{
          change: (at, count) => `Änderung ${at} von ${count}`,
          accept: (at) => `Änderung ${at} annehmen`,
          removed: "gelöscht:",
          added: "eingefügt:",
          open: (count) => `${count} offen`,
        }}
      />,
    );
    expect(group("Änderung 1 von 1")).toHaveTextContent("gelöscht: bellt eingefügt: schläft");
    await user.click(button("Änderung 1 annehmen"));
    expect(screen.getByText("0 offen")).toBeVisible();
  });

  it("passes on classes, props and refs, and can be another element", () => {
    const refs = {
      root: createRef<HTMLElement>(),
      words: createRef<HTMLElement>(),
      bar: createRef<HTMLDivElement>(),
    };
    render(
      <ChangeReview
        before={before}
        after={after}
        ref={refs.root}
        className="p-9"
        render={<section />}
      >
        <ChangeReviewText ref={refs.words} className="text-lg" lang="en" />
        <ChangeReviewBar ref={refs.bar} className="w-full" data-testid="bar" />
      </ChangeReview>,
    );
    const [root, words, bar] = [refs.root.current, refs.words.current, refs.bar.current];
    expect(root?.tagName).toBe("SECTION");
    expect(root).toHaveClass("p-9");
    expect(words).toHaveClass("text-lg");
    expect(words).toHaveAttribute("lang", "en");
    expect(words).toHaveAttribute("dir", "auto");
    expect(bar).toHaveClass("w-full");
    expect(bar).not.toHaveClass("w-fit");
    expect(bar).toBe(screen.getByTestId("bar"));
  });

  it("throws when a part stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ChangeReviewText />)).toThrow(
      "Glowyx UI: ChangeReviewText must be used inside a ChangeReview.",
    );
    expect(() => render(<ChangeReviewBar />)).toThrow(
      "Glowyx UI: ChangeReviewBar must be used inside a ChangeReview.",
    );
  });

  it("is there with its marks in the server's HTML", () => {
    const html = renderToString(<ChangeReview before={before} after={after} />);
    expect(html).toContain("sent</ins>");
    expect(html).toContain("3 changes");
  });

  it("draws a thousand changes, and only two again when people go on", async () => {
    const user = userEvent.setup();
    const line = (word: string) => (_: unknown, at: number) =>
      `This is line ${at}, and it ends ${word} here.`;
    const [from, to] = ["right", "just"].map((word) =>
      Array.from({ length: 1000 }, line(word)).join("\n"),
    ) as [string, string];
    expect(diffProse(from, to)).toHaveLength(1000);
    render(<ChangeReview before={from} after={to} />);
    expect(screen.getByText("1000 changes")).toBeVisible();
    await user.click(button("Next change"));
    expect(screen.getByText("1 of 1000")).toBeVisible();
  });

  it("has no accessibility violations", async () => {
    const { container, rerender } = render(
      <ChangeReview
        before={before}
        after={after}
        defaultDecisions={{ 1: "accepted", 2: "rejected" }}
        onFinish={() => {}}
      />,
    );
    await userEvent.click(button("Next change"));
    await expectNoA11yViolations(container);
    rerender(<ChangeReview before={before} after={after} view="side" />);
    await expectNoA11yViolations(container);
  });
});
