import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { type ComponentProps, createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ExamNavigator, type ExamNavigatorItem } from "./exam-navigator.js";

const items: ExamNavigatorItem[] = [
  { id: "a", status: "answered" },
  { id: "b", status: "answered", flagged: true },
  { id: "c" },
  { id: "d", flagged: true },
  { id: "e" },
];

const Made = forwardRef<HTMLElement, Partial<ComponentProps<typeof ExamNavigator>>>(
  function Made(props, ref) {
    return <ExamNavigator ref={ref} items={items} {...props} />;
  },
);
const question = (number: number) =>
  screen.getByRole("button", { name: new RegExp(`^Question ${number},`) });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

/** Keeps the marks, as an app does. */
function Marked({ onFlagChange }: Pick<ComponentProps<typeof ExamNavigator>, "onFlagChange">) {
  const [own, setOwn] = useState(items);
  return (
    <ExamNavigator
      items={own}
      onFlagChange={(id, flagged) => {
        onFlagChange?.(id, flagged);
        setOwn(own.map((item) => (item.id === id ? { ...item, flagged } : item)));
      }}
    />
  );
}

describe("ExamNavigator", () => {
  it("says of each question what it is", () => {
    render(<Made defaultValue="c" />);
    const names = within(screen.getByRole("list"))
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(names).toEqual([
      "Question 1, answered",
      "Question 2, answered, marked",
      "Question 3, not answered",
      "Question 4, not answered, marked",
      "Question 5, not answered",
    ]);
    expect(question(3)).toHaveAttribute("aria-current", "true");
    expect(question(4)).not.toHaveAttribute("aria-current");
  });

  it("goes to a question, and doesn't come back for the one that is there", () => {
    const onValueChange = vi.fn();
    render(<Made onValueChange={onValueChange} />);
    expect(question(1)).toHaveAttribute("aria-current", "true");
    fireEvent.click(question(1));
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(question(4));
    expect(onValueChange).toHaveBeenCalledWith("d");
    expect(question(4)).toHaveAttribute("aria-current", "true");
  });

  it("leads from open to open and from mark to mark, round and round", () => {
    const onValueChange = vi.fn();
    render(<Made onValueChange={onValueChange} />);
    expect(screen.getByText("2 of 5 answered")).toBeInTheDocument();
    press("3 open");
    press("3 open");
    press("3 open");
    press("3 open");
    expect(onValueChange.mock.calls.flat()).toEqual(["c", "d", "e", "c"]);
    press("2 marked");
    press("2 marked");
    expect(onValueChange.mock.calls.flat().slice(4)).toEqual(["d", "b"]);
  });

  it("says to a screen reader which question open and marked have led to", () => {
    vi.useFakeTimers();
    const said = () => {
      act(() => vi.advanceTimersByTime(1000));
      return document.querySelector("[role=status]")?.textContent;
    };
    const { rerender } = render(<Made />);
    press("3 open");
    expect(said()).toBe("Question 3, not answered");
    press("2 marked");
    expect(said()).toBe("Question 4, not answered, marked");
    fireEvent.click(question(1));
    act(() => vi.advanceTimersByTime(10_000));
    expect(said()).toBe("");
    // The only one that is left may be the one that is there.
    rerender(<Made items={[{ id: "a" }, { id: "b", status: "answered" }]} />);
    press("1 open");
    expect(said()).toBe("Question 1, not answered");
    vi.useRealTimers();
  });

  it("leaves out what there is none of", () => {
    render(<Made items={[{ id: "a", status: "answered" }]} />);
    expect(screen.getByText("1 of 1 answered")).toBeInTheDocument();
    expect(screen.queryByText(/open|marked/)).toBeNull();
  });

  it("leaves the question to its owner", () => {
    const onValueChange = vi.fn();
    render(<Made value="b" onValueChange={onValueChange} />);
    fireEvent.click(question(3));
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(question(2)).toHaveAttribute("aria-current", "true");
  });

  it("marks the current one", () => {
    const onFlagChange = vi.fn();
    render(<Marked onFlagChange={onFlagChange} />);
    const flag = () => screen.getByRole("button", { name: "Look at it again" });
    expect(flag()).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(flag());
    expect(onFlagChange).toHaveBeenCalledWith("a", true);
    expect(flag()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Question 1, answered, marked" })).toBeVisible();
    fireEvent.click(question(3));
    expect(flag()).toHaveAttribute("aria-pressed", "false");
  });

  it("has only the next one in a linear test, and says why", () => {
    const onValueChange = vi.fn();
    render(<Made linear defaultValue="b" onValueChange={onValueChange} />);
    const list = within(screen.getByRole("list"));
    expect(list.getAllByRole("button").map((button) => button.textContent)).toEqual(["2", "3"]);
    expect(screen.getByText("Question 1, answered")).toBeInTheDocument();
    expect(screen.getByText("You can't go back to an earlier question.")).toBeVisible();
    // The words count, but lead nowhere.
    expect(screen.queryByRole("button", { name: "3 open" })).toBeNull();
    expect(screen.getByText("3 open")).toBeVisible();
    fireEvent.click(question(3));
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("button", { name: /^Question 2/ })).toBeNull();
  });

  it("keeps the questions of a section together, and counts on", () => {
    render(
      <Made
        items={[
          { id: "a", section: "Listening" },
          { id: "b", section: "Listening" },
          { id: "c", section: "Reading" },
          { id: "d", section: "Reading", label: "3b" },
        ]}
      />,
    );
    const reading = within(screen.getByRole("list", { name: "Reading" }));
    expect(reading.getAllByRole("button").map((button) => button.textContent)).toEqual(["3", "3b"]);
  });

  it("scrolls its row to the current question, and not the page", () => {
    const scrollBy = vi.fn();
    const page = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollBy = scrollBy;
    const { rerender } = render(<Made layout="row" value="a" />);
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 0, behavior: "instant" });
    rerender(<Made layout="row" value="e" />);
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 0, behavior: "smooth" });
    expect(scrollBy).toHaveBeenCalledTimes(2);
    // An answer doesn't take somebody back who has scrolled on.
    rerender(<Made layout="row" value="e" items={[...items]} />);
    rerender(<Made value="a" />);
    expect(scrollBy).toHaveBeenCalledTimes(2);
    // The questions may come after the row.
    rerender(<Made layout="row" value="c" items={[]} />);
    expect(scrollBy).toHaveBeenCalledTimes(2);
    rerender(<Made layout="row" value="c" />);
    expect(scrollBy).toHaveBeenCalledTimes(3);
    expect(page).not.toHaveBeenCalled();
    page.mockRestore();
    Reflect.deleteProperty(Element.prototype, "scrollBy");
  });

  // As in jsdom, where people try their own pages.
  it("is drawn as a row where nothing can scroll", () => {
    expect("scrollBy" in Element.prototype).toBe(false);
    render(<Made layout="row" value="e" />);
    expect(screen.getAllByRole("button").length).toBeGreaterThan(1);
  });

  it("takes other words, a ref, a class and other props", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Made
        ref={ref}
        id="exam"
        className="gap-8"
        summary={false}
        labels={{ name: "Fragen", question: (label) => `Frage ${label}`, answered: "beantwortet" }}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Fragen" })).toBe(ref.current);
    expect(ref.current).toHaveAttribute("id", "exam");
    expect(ref.current).toHaveClass("gap-8");
    expect(screen.getByRole("button", { name: "Frage 1, beantwortet" })).toBeVisible();
    expect(screen.queryByText(/answered$/)).toBeNull();
  });

  it("renders on a server, and without questions", () => {
    expect(renderToString(<Made />)).toContain("2 of 5 answered");
    render(<Made items={[]} onFlagChange={() => {}} />);
    expect(screen.getByText("0 of 0 answered")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <>
        <Made onFlagChange={() => {}} />
        <Made linear labels={{ name: "Linear" }} />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
