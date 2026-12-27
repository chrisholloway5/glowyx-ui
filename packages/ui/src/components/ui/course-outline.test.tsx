import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { type ComponentProps, createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { CourseOutline, type CourseOutlineChapter } from "./course-outline.js";

const chapters: CourseOutlineChapter[] = [
  {
    id: "clay",
    title: "Clay",
    lessons: [
      { id: "wedge", title: "Wedging", href: "/wedge", kind: "video", minutes: 8, status: "done" },
      { id: "centre", title: "Centring", href: "/centre", kind: "video", minutes: 12 },
    ],
  },
  {
    id: "glaze",
    title: "Glazing",
    lessons: [
      {
        id: "ash",
        title: "Ash glazes",
        href: "/ash",
        kind: "text",
        minutes: 20,
        status: "started",
        progress: 0.4,
      },
      { id: "kiln", title: "The kiln", href: "/kiln", kind: "quiz" },
    ],
  },
  {
    id: "fire",
    title: "Firing",
    lessons: [
      {
        id: "raku",
        title: "Raku",
        href: "/raku",
        kind: "task",
        minutes: 90,
        locked: "After the quiz",
      },
      { id: "talk", title: "Questions", href: "/talk", kind: "live", locked: true, preview: true },
    ],
  },
];

const Made = forwardRef<HTMLElement, Partial<ComponentProps<typeof CourseOutline>>>(
  function Made(props, ref) {
    return <CourseOutline ref={ref} locale="en-GB" chapters={chapters} {...props} />;
  },
);
const chapter = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
const isOpen = (name: string) => chapter(name).getAttribute("aria-expanded") === "true";
const link = (name: string) => screen.getByRole("link", { name, hidden: true });
const row = (name: string) => screen.getByText(name).closest("[data-slot=course-outline-lesson]");
const box = (name: string) =>
  screen.getByRole("checkbox", { name: `Mark “${name}” as done`, hidden: true });

/** A router's link. */
const RouterLink = ({ to, ...props }: { to: string } & ComponentProps<"a">) => (
  <a data-router="" href={to} {...props}>
    {props.children}
  </a>
);

/** Goes from lesson to lesson, as a page does. */
function Pages() {
  const [current, setCurrent] = useState("ash");
  return (
    <>
      <button type="button" onClick={() => setCurrent("raku")}>
        Go on
      </button>
      <Made current={current} />
    </>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("CourseOutline", () => {
  it("opens the chapter of the current lesson, and marks that one", () => {
    render(<Made current="ash" />);
    expect([isOpen("Clay"), isOpen("Glazing"), isOpen("Firing")]).toEqual([false, true, false]);
    expect(link("Ash glazes")).toHaveAttribute("aria-current", "page");
    expect(link("The kiln")).not.toHaveAttribute("aria-current");
    expect(link("Ash glazes")).toHaveAttribute("href", "/ash");
  });

  it("opens where there is something left to do, or what it is told", () => {
    const { unmount } = render(<Made defaultMarks={{ centre: true }} />);
    expect([isOpen("Clay"), isOpen("Glazing")]).toEqual([false, true]);
    unmount();
    render(<Made defaultOpen={["clay", "fire"]} />);
    expect([isOpen("Clay"), isOpen("Glazing"), isOpen("Firing")]).toEqual([true, false, true]);
  });

  it("opens the next chapter when the page goes on, and leaves the others", () => {
    render(<Pages />);
    fireEvent.click(chapter("Clay"));
    fireEvent.click(screen.getByRole("button", { name: "Go on" }));
    expect([isOpen("Clay"), isOpen("Glazing"), isOpen("Firing")]).toEqual([true, true, true]);
    fireEvent.click(chapter("Firing"));
    expect(isOpen("Firing")).toBe(false);
  });

  it("says what is left", () => {
    render(<Made />);
    expect(chapter("Clay")).toHaveTextContent("1 of 2 done · 12 mins left");
    expect(chapter("Glazing")).toHaveTextContent("0 of 2 done · 12 mins left");
    expect(chapter("Firing")).toHaveTextContent("2 lessons · 1 hr 30 mins");
    expect(row("Ash glazes")).toHaveTextContent("Ash glazesStarted, 40%Reading12 mins left");
    expect(row("Wedging")).toHaveTextContent("WedgingDoneVideo8 mins");
  });

  it("says that a lesson has begun when nobody knows how far, and doesn't round a sum up twice", () => {
    const lessons = [
      { id: "a", title: "Slab", kind: "video" as const, status: "started" as const },
      {
        id: "b",
        title: "Coil",
        kind: "video" as const,
        minutes: 10,
        status: "started" as const,
        progress: 0.7,
      },
      { id: "c", title: "Pinch", kind: "video" as const },
    ];
    render(<Made chapters={[{ id: "hand", title: "By hand", lessons }]} />);
    expect(row("Slab")).toHaveTextContent(/^SlabStartedVideo$/);
    expect(row("Slab")).toHaveAttribute("data-state", "started");
    expect(row("Slab")?.querySelector("[data-slot=course-outline-part]")).not.toBeNull();
    expect(row("Pinch")).toHaveAttribute("data-state", "new");
    expect(row("Coil")).toHaveTextContent("3 mins left");
    expect(chapter("By hand")).toHaveTextContent("3 mins left");
  });

  it("opens the right chapter when the chapters come later", () => {
    const { rerender, unmount } = render(<Made chapters={[]} current="ash" />);
    rerender(<Made current="ash" />);
    expect([isOpen("Clay"), isOpen("Glazing")]).toEqual([false, true]);
    unmount();
    const second = render(<Made chapters={[]} />);
    second.rerender(<Made />);
    expect([isOpen("Clay"), isOpen("Glazing")]).toEqual([true, false]);
    fireEvent.click(chapter("Clay"));
    second.rerender(<Made chapters={[...chapters]} />);
    expect(isOpen("Clay")).toBe(false);
    second.unmount();
    const third = render(<Made chapters={[]} defaultOpen={[]} />);
    third.rerender(<Made defaultOpen={[]} />);
    expect(isOpen("Clay")).toBe(false);
  });

  it("only lists a lesson that a router has no link for", () => {
    render(
      <Made
        renderLink={({ id }) => (id === "centre" ? null : <RouterLink to={`/kurs/${id}`} />)}
      />,
    );
    expect(link("Wedging")).toHaveAttribute("href", "/kurs/wedge");
    expect(link("Centring")).not.toHaveAttribute("href");
    expect(row("Centring")).not.toHaveClass("hover:bg-muted");
  });

  it("has no line of progress while nothing has begun", () => {
    const one = [
      { id: "a", title: "A", lessons: [{ id: "b", title: "B", kind: "text" as const }] },
    ];
    const line = () => document.querySelector("[data-slot=course-outline-line]");
    const { rerender } = render(<Made chapters={one} />);
    expect(line()).toBeNull();
    expect(chapter("A")).toHaveTextContent(/^A1 lesson$/);
    rerender(<Made chapters={one} markable />);
    expect(line()).not.toBeNull();
  });

  it("lets the hand win over what was watched", () => {
    const onMarksChange = vi.fn();
    render(<Made markable onMarksChange={onMarksChange} />);
    expect(box("Wedging")).toBeChecked();
    fireEvent.click(box("Wedging"));
    expect(box("Wedging")).not.toBeChecked();
    expect(onMarksChange).toHaveBeenLastCalledWith({ wedge: false }, { id: "wedge", done: false });
    expect(chapter("Clay")).toHaveTextContent("2 lessons · 20 mins");
    fireEvent.click(box("Wedging"));
    fireEvent.click(box("Centring"));
    expect(onMarksChange).toHaveBeenLastCalledWith(
      { wedge: true, centre: true },
      { id: "centre", done: true },
    );
    expect(chapter("Clay")).toHaveTextContent("All done");
  });

  it("leaves the marks and the chapters to their owner", () => {
    const onMarksChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Made
        markable
        marks={{ wedge: false }}
        open={["clay"]}
        {...{ onMarksChange, onOpenChange }}
      />,
    );
    fireEvent.click(box("Centring"));
    expect(onMarksChange).toHaveBeenCalledWith(
      { wedge: false, centre: true },
      { id: "centre", done: true },
    );
    expect(box("Centring")).not.toBeChecked();
    fireEvent.click(chapter("Glazing"));
    expect(onOpenChange).toHaveBeenCalledWith(["clay", "glaze"]);
    expect(isOpen("Glazing")).toBe(false);
  });

  it("doesn't lead to a locked lesson, and says why", () => {
    render(<Made markable defaultOpen={["fire"]} />);
    expect(link("Raku")).not.toHaveAttribute("href");
    expect(link("Raku")).toHaveAttribute("aria-disabled", "true");
    expect(row("Raku")).toHaveTextContent("RakuAfter the quizLocked");
    expect(within(row("Raku") as HTMLElement).queryByRole("checkbox")).toBeNull();
    expect(row("Questions")).toHaveTextContent("Preview");
  });

  it("searches lessons and chapters, and opens what fits", async () => {
    const onOpenChange = vi.fn();
    render(<Made search current="wedge" onOpenChange={onOpenChange} />);
    const field = screen.getByRole("searchbox", { name: "Search lessons" });
    fireEvent.change(field, { target: { value: "kiln" } });
    expect(screen.queryByText("Clay")).toBeNull();
    expect(isOpen("Glazing")).toBe(true);
    expect(screen.queryByText("Ash glazes")).toBeNull();
    // Of the whole chapter, not of what was found.
    expect(chapter("Glazing")).toHaveTextContent("0 of 2 done");
    fireEvent.click(chapter("Glazing"));
    expect(isOpen("Glazing")).toBe(false);
    fireEvent.change(field, { target: { value: "firing" } });
    expect(isOpen("Firing")).toBe(true);
    expect(row("Raku")).toBeInTheDocument();
    fireEvent.change(field, { target: { value: "glass" } });
    expect(screen.getByText("No lesson has “glass”.")).toBeInTheDocument();
    fireEvent.change(field, { target: { value: "" } });
    expect([isOpen("Clay"), isOpen("Glazing"), isOpen("Firing")]).toEqual([true, false, false]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("shows when a live lesson is, until it is over", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-24T11:58:30Z") });
    const live = [
      {
        id: "a",
        title: "Talks",
        lessons: [
          {
            id: "b",
            title: "Questions",
            kind: "live" as const,
            minutes: 30,
            startsAt: "2026-12-24T12:00:00Z",
          },
        ],
      },
    ];
    render(<Made chapters={live} />);
    expect(row("Questions")?.querySelector("time")).toHaveTextContent("24 Dec");
    act(() => vi.advanceTimersByTime(2 * 60_000));
    expect(row("Questions")).toHaveTextContent("Live now");
    act(() => vi.advanceTimersByTime(31 * 60_000));
    expect(row("Questions")).not.toHaveTextContent("Live now");
    expect(row("Questions")?.querySelector("time")).toBeNull();
  });

  it("takes a router's link, other words, a ref, a class and other props", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Made
        ref={ref}
        className="gap-6"
        id="course"
        labels={{ name: "Kursinhalt", lessons: (count) => `${count} Lektionen` }}
        renderLink={({ id }) => <RouterLink to={`/kurs/${id}`} />}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Kursinhalt" })).toBe(ref.current);
    expect(ref.current).toHaveClass("gap-6");
    expect(ref.current).toHaveAttribute("id", "course");
    expect(chapter("Firing")).toHaveTextContent("2 Lektionen");
    expect(link("Centring")).toHaveAttribute("href", "/kurs/centre");
    expect(link("Centring")).toHaveAttribute("data-router");
  });

  it("doesn't run an address that is a script", () => {
    const bad = [
      {
        id: "a",
        title: "A",
        lessons: [{ id: "b", title: "B", kind: "text" as const, href: "javascript:alert(1)" }],
      },
    ];
    render(<Made chapters={bad} />);
    expect(link("B")).not.toHaveAttribute("href");
  });

  it("renders on a server, and without chapters", () => {
    expect(renderToString(<Made />)).toContain("Glazing");
    render(<Made chapters={[]} />);
    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Made markable search current="ash" />);
    await expectNoA11yViolations(container);
  });
});
