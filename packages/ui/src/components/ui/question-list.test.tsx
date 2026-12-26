import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { Question } from "../../lib/question-list-text.js";
import { QuestionItem, QuestionList } from "./question-list.js";
import { Section, SectionTitle } from "./section-parts.js";

const questions: Question[] = [
  { id: "delivery", question: "How long does delivery take?", answer: "Two working days." },
  {
    id: "refunds",
    question: "How do refunds work?",
    answer: "Within a week.\n\nTo the same card.",
    updated: "2026-03-14",
  },
  {
    id: "repairs",
    question: "Do you repair lids?",
    answer: (
      <>
        <p>Yes. Send us</p>
        <ul>
          <li>a photo</li>
        </ul>
      </>
    ),
  },
];

/** A component of the caller's, which hides how many questions it draws. */
const Mine = () => (
  <>
    {questions.map((each) => (
      <QuestionItem key={each.id} question={each} />
    ))}
  </>
);

const trigger = (name: string) => screen.getByRole("button", { name });
const isOpen = (name: string) => trigger(name).getAttribute("aria-expanded") === "true";
const slot = (container: Element, name: string) =>
  container.querySelector<HTMLElement>(`[data-slot=${name}]`);

/** Follows a link on the page, as a browser does. */
const moment = () => new Promise((resolve) => setTimeout(resolve, 60));

async function follow(hash: string) {
  await act(async () => {
    history.pushState(null, "", hash || location.pathname);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await moment();
  });
  // React 18 draws only now, and the question opens a frame after that.
  await act(moment);
}

beforeEach(() => history.replaceState(null, "", location.pathname));
afterEach(() => history.replaceState(null, "", location.pathname));

describe("QuestionList", () => {
  it("keeps closed answers in the page, and opens several at once", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <QuestionList questions={questions} onValueChange={onValueChange} />,
    );
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    const closed = container.querySelectorAll("[data-slot=accordion-content]");
    expect(closed).toHaveLength(3);
    for (const panel of closed) expect(panel.getAttribute("hidden")).toBe("until-found");
    expect(container.textContent).toContain("Two working days.");
    await expectNoA11yViolations(container);

    fireEvent.click(trigger("How long does delivery take?"));
    fireEvent.click(trigger("How do refunds work?"));
    expect(isOpen("How long does delivery take?")).toBe(true);
    expect(isOpen("How do refunds work?")).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(["delivery", "refunds"], expect.anything());
    expect(screen.getAllByRole("region")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("begins with the answers of defaultValue, and lets an owner hold them", () => {
    const { unmount } = render(<QuestionList questions={questions} defaultValue={["refunds"]} />);
    expect(isOpen("How do refunds work?")).toBe(true);
    expect(isOpen("Do you repair lids?")).toBe(false);
    unmount();
    render(<QuestionList questions={questions} value={["repairs"]} />);
    fireEvent.click(trigger("How do refunds work?"));
    expect(isOpen("How do refunds work?")).toBe(false);
    expect(isOpen("Do you repair lids?")).toBe(true);
  });

  it("shows one answer at a time where that is asked for", () => {
    render(<QuestionList questions={questions} multiple={false} />);
    fireEvent.click(trigger("How long does delivery take?"));
    fireEvent.click(trigger("How do refunds work?"));
    expect(isOpen("How long does delivery take?")).toBe(false);
    expect(isOpen("How do refunds work?")).toBe(true);
  });

  it("has a button for the link beside an open answer only", () => {
    const { container } = render(
      <QuestionList questions={questions} defaultValue={["delivery"]} />,
    );
    const copy = trigger("Copy link to: How long does delivery take?");
    expect(screen.getByRole("region").contains(copy)).toBe(true);
    expect(container.querySelectorAll("[data-slot=copy-button]")).toHaveLength(1);
  });

  it("copies the address of the answer, and leaves the page's alone", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), { clipboard: { writeText } }),
    );
    const before = location.href;
    const entries = history.length;
    render(<QuestionList questions={questions} />);
    fireEvent.click(trigger("How do refunds work?"));
    fireEvent.click(trigger("Copy link to: How do refunds work?"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${before}#refunds`));
    expect(location.href).toBe(before);
    expect(history.length).toBe(entries);
    vi.unstubAllGlobals();
  });

  it("leaves the button out with linkable={false}", () => {
    render(<QuestionList questions={questions} defaultValue={["refunds"]} linkable={false} />);
    expect(screen.queryByRole("button", { name: /^Copy/ })).toBeNull();
  });

  it("says when an answer was changed, in the language of the list", () => {
    const { container, rerender } = render(<QuestionList questions={questions} layout="open" />);
    const time = () => slot(container, "question-updated")?.querySelector("time");
    expect(time()?.textContent).toBe("Updated March 14, 2026");
    expect(time()?.getAttribute("datetime")).toBe("2026-03-14");
    rerender(
      <QuestionList
        questions={questions}
        layout="open"
        locale="de"
        labels={{ updated: (date) => `Geändert am ${date}` }}
      />,
    );
    expect(time()?.textContent).toBe("Geändert am 14. März 2026");
    const [, wrong] = questions as [Question, Question];
    rerender(<QuestionList questions={[{ ...wrong, updated: "soon" }]} layout="open" />);
    expect(slot(container, "question-updated")).toBeNull();
  });

  it("makes paragraphs of a text with empty lines", () => {
    const { container } = render(<QuestionList questions={questions} layout="open" />);
    const answers = container.querySelectorAll("[data-slot=question-answer]");
    expect(answers[0]?.querySelectorAll("p")).toHaveLength(1);
    expect(answers[1]?.querySelectorAll("p:not([data-slot])")).toHaveLength(2);
  });
});

describe("the layout open", () => {
  it("is headings and text, without a button", async () => {
    const { container } = render(<QuestionList questions={questions} layout="open" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getAllByRole("heading").map((heading) => heading.id)).toEqual([
      "delivery",
      "refunds",
      "repairs",
    ]);
    expect(container.querySelector("[data-slot^=accordion]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("has the buttons for the links when they are asked for", () => {
    render(<QuestionList questions={questions} layout="open" linkable />);
    expect(screen.getAllByRole("button", { name: /^Copy link to: / })).toHaveLength(3);
  });
});

describe("one question", () => {
  it("is open, without a button and without a chevron", () => {
    const { container, rerender } = render(<QuestionList questions={questions.slice(0, 1)} />);
    expect(screen.queryByRole("button", { name: "How long does delivery take?" })).toBeNull();
    expect(slot(container, "question-chevron")).toBeNull();
    expect(screen.getByText("Two working days.").closest("[hidden]")).toBeNull();
    const [first, second] = questions as [Question, Question];
    rerender(
      <QuestionList>
        <QuestionItem question={first} />
      </QuestionList>,
    );
    expect(slot(container, "question-chevron")).toBeNull();
    rerender(
      <QuestionList>
        <QuestionItem question={first} />
        <QuestionItem question={second} />
      </QuestionList>,
    );
    expect(container.querySelectorAll("[data-slot=question-chevron]")).toHaveLength(2);
  });

  it("isn't guessed at behind a component of the caller's", () => {
    const { container } = render(
      <QuestionList>
        <Mine />
      </QuestionList>,
    );
    expect(container.querySelectorAll("[data-slot=question-chevron]")).toHaveLength(3);
  });

  it("has an empty list without a complaint", () => {
    const { container } = render(<QuestionList questions={[]} />);
    expect(slot(container, "question-list")?.childElementCount).toBe(0);
  });
});

describe("the address", () => {
  it("opens the answer that it names, and gives its question the focus", async () => {
    history.replaceState(null, "", "#refunds");
    const onValueChange = vi.fn();
    render(<QuestionList questions={questions} onValueChange={onValueChange} />);
    await waitFor(() => expect(isOpen("How do refunds work?")).toBe(true));
    await waitFor(() => expect(document.activeElement).toBe(trigger("How do refunds work?")));
    expect(isOpen("How long does delivery take?")).toBe(false);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(["refunds"], expect.anything());
  });

  it("opens another one later, and writes nothing into it", async () => {
    render(<QuestionList questions={questions} defaultValue={["delivery"]} />);
    await follow("#repairs");
    expect(isOpen("Do you repair lids?")).toBe(true);
    expect(isOpen("How long does delivery take?")).toBe(true);
    const entries = history.length;
    fireEvent.click(trigger("Do you repair lids?"));
    fireEvent.click(trigger("How do refunds work?"));
    expect(isOpen("Do you repair lids?")).toBe(false);
    expect(location.hash).toBe("#repairs");
    expect(history.length).toBe(entries);
    // Closed by hand it stays closed, until somebody asks for it again.
    await follow("#elsewhere");
    expect(isOpen("Do you repair lids?")).toBe(false);
    await follow("#repairs");
    expect(isOpen("Do you repair lids?")).toBe(true);
  });

  it("opens it again when the same link is followed twice", async () => {
    render(
      <>
        <a href="#refunds">Refunds</a>
        <QuestionList questions={questions} />
      </>,
    );
    await follow("#refunds");
    fireEvent.click(trigger("How do refunds work?"));
    expect(isOpen("How do refunds work?")).toBe(false);
    fireEvent.click(screen.getByRole("link", { name: "Refunds" }));
    await waitFor(() => expect(isOpen("How do refunds work?")).toBe(true));
  });

  it("doesn't take the focus again when a search brings the question back", async () => {
    history.replaceState(null, "", "#refunds");
    const list = (shown: readonly Question[]) => (
      <>
        <input aria-label="Search" />
        <QuestionList questions={shown} />
      </>
    );
    const { rerender } = render(list(questions));
    await waitFor(() => expect(document.activeElement).toBe(trigger("How do refunds work?")));
    const field = screen.getByRole("textbox");
    field.focus();
    const [first, , third] = questions as [Question, Question, Question];
    rerender(list([first, third]));
    rerender(list(questions));
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
    expect(document.activeElement).toBe(field);
  });

  it("knows ids in any script, and leaves one alone that it doesn't have", async () => {
    const [first, second] = questions as [Question, Question];
    history.replaceState(null, "", `#${encodeURIComponent("Größe %")}`);
    render(<QuestionList questions={[first, { ...second, id: "Größe %" }]} />);
    await waitFor(() => expect(isOpen("How do refunds work?")).toBe(true));
    await follow("#nothing-here");
    expect(isOpen("How long does delivery take?")).toBe(false);
  });
});

describe("QuestionItem", () => {
  it("takes other words for the question, a line under it, and children for the answer", () => {
    const [first, second] = questions as [Question, Question];
    const { container } = render(
      <QuestionList>
        <QuestionItem
          question={first}
          heading={
            <>
              How long does <mark>delivery</mark> take?
            </>
          }
          note="Two working days."
        >
          <p>Three, to the islands.</p>
        </QuestionItem>
        <QuestionItem question={second} />
      </QuestionList>,
    );
    const button = trigger("How long does delivery take?");
    expect(within(button).getByText("delivery").tagName).toBe("MARK");
    const note = slot(container, "question-note");
    expect(note?.textContent).toBe("Two working days.");
    // It is no part of the button, whose name would be a whole paragraph.
    expect(button.contains(note)).toBe(false);
    expect(slot(container, "question-answer")?.textContent).toBe("Three, to the islands.");
  });

  it("passes on props, a class, a ref and another element", () => {
    const root = createRef<HTMLElement>();
    const item = createRef<HTMLElement>();
    const [first, second] = questions as [Question, Question];
    render(
      <QuestionList ref={root} className="gap-12" data-testid="list">
        <QuestionItem ref={item} question={first} className="px-9" render={<article />} />
        <QuestionItem question={second} />
      </QuestionList>,
    );
    expect(root.current).toBe(screen.getByTestId("list"));
    expect(root.current?.className).toContain("gap-12");
    expect(item.current?.tagName).toBe("ARTICLE");
    expect(item.current?.className).toContain("px-9");
    expect(item.current?.dataset.slot).toBe("question");
  });
});

describe("the headings", () => {
  it("are one level below the section's title, or as told", () => {
    const { rerender } = render(
      <Section headingLevel={3}>
        <SectionTitle>Questions</SectionTitle>
        <QuestionList questions={questions} />
      </Section>,
    );
    expect(screen.getAllByRole("heading", { level: 4 })).toHaveLength(3);
    rerender(<QuestionList questions={questions} headingLevel={2} />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(3);
    rerender(<QuestionList questions={questions} headingLevel={5} layout="open" />);
    expect(screen.getAllByRole("heading", { level: 5 })).toHaveLength(3);
  });
});

describe("on a server", () => {
  it("has every answer in the HTML, also for a page without a script", () => {
    const html = renderToString(<QuestionList questions={questions} />);
    expect(html).toContain("Two working days.");
    expect(html).toContain("a photo");
    expect(html).toContain("noscript:");
    expect(html).toContain('id="refunds"');
  });

  it("leaves out `hidden`, which Tailwind's reset would hold against every class", () => {
    const panels = renderToString(<QuestionList questions={questions} />).match(
      /<div[^>]*data-slot="accordion-content"[^>]*>/g,
    );
    expect(panels).toHaveLength(3);
    for (const panel of panels ?? []) expect(panel).not.toMatch(/\shidden(?:=|\s|>)/);
  });
});
