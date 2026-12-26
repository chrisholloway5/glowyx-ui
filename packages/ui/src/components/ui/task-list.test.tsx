import { render, screen, within } from "@testing-library/react";
import { type ComponentPropsWithoutRef, createRef, Fragment, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  TaskList,
  TaskListGroup,
  TaskListItem,
  type TaskListItemData,
  TaskListSummary,
} from "./task-list.js";

const parts: TaskListItemData[] = [
  { id: "contact", title: "Contact details", href: "/contact", status: "done" },
  { id: "plan", title: "Your plan", href: "/plan", hint: "Two pages at most", status: "started" },
  { id: "costs", title: "Costs", href: "/costs" },
  {
    id: "send",
    title: "Send it in",
    href: "/send",
    status: "blocked",
    reason: "Start with Your plan",
  },
];
const link = (name: string) => screen.getByRole("link", { name });

const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<"a"> & { to: string }>(
  function RouterLink({ to, children, ...props }, ref) {
    return (
      <a ref={ref} {...props} href={`/app${to}`} data-router="">
        {children}
      </a>
    );
  },
);

describe("TaskList", () => {
  it("names a link by its title alone, and describes it by its state and its hint", async () => {
    const { container } = render(<TaskList items={parts} />);
    expect(link("Contact details")).toHaveAccessibleDescription("Done");
    expect(link("Your plan")).toHaveAccessibleDescription("Started Two pages at most");
    expect(link("Costs")).toHaveAccessibleDescription("To do");
    expect(link("Costs")).toHaveAttribute("href", "/costs");
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(4);
    await expectNoA11yViolations(container);
  });

  it("shows a blocked part as text, and says why", () => {
    render(<TaskList items={parts} />);
    expect(screen.queryByRole("link", { name: "Send it in" })).toBeNull();
    const item = screen.getByText("Send it in").closest("li") as HTMLElement;
    expect(item).toHaveTextContent("Start with Your plan");
    expect(item).toHaveTextContent("Not yet");
    expect(item).toHaveAttribute("data-status", "blocked");
  });

  it("is text without an address", () => {
    render(<TaskList items={[{ id: "a", title: "References", status: "waiting" }]} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("listitem")).toHaveTextContent("ReferencesWaiting");
  });

  it("shows a state that it doesn't know as it is", () => {
    render(
      <TaskList
        items={[
          { id: "a", title: "References", href: "/a", status: "In review" },
          { id: "b", title: "Budget", href: "/b", status: "toString" },
        ]}
      />,
    );
    expect(link("References")).toHaveAccessibleDescription("In review");
    expect(link("Budget")).toHaveAccessibleDescription("toString");
    // "14 days left" would read "days left 14" in a page from right to left.
    expect(screen.getByText("In review").tagName).toBe("BDI");
  });

  it("says why something is wrong", () => {
    render(
      <TaskList
        items={[
          { id: "a", title: "Bank", href: "/a", status: "error", reason: "A digit is missing" },
        ]}
      />,
    );
    expect(link("Bank")).toHaveAccessibleDescription("Problem A digit is missing");
  });

  it("puts groups under headings, and leaves out one without parts", async () => {
    const { container } = render(
      <TaskList>
        <TaskListGroup heading="About you" headingLevel={3}>
          <TaskListItem title="Contact details" href="/contact" />
        </TaskListGroup>
        <TaskListGroup heading="Papers">
          {false}
          {[]}
        </TaskListGroup>
      </TaskList>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "About you" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "About you" })).toBeInTheDocument();
    expect(screen.queryByText("Papers")).toBeNull();
    expect(screen.getAllByRole("list")).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  it("counts what is done, through groups and fragments and beside data", () => {
    render(
      <TaskList items={parts}>
        <TaskListSummary />
        <TaskListGroup heading="About you">
          <Fragment key="both">
            <TaskListItem title="Name" status="done" />
            <TaskListItem title="Age" status="waiting" />
          </Fragment>
          {null}
        </TaskListGroup>
      </TaskList>,
    );
    // In a page from right to left it would else read "of 6 parts done 2".
    expect(screen.getByText("2 of 6 parts done").tagName).toBe("BDI");
  });

  it("takes the count from the app, and shows none without parts", () => {
    const { container, rerender } = render(
      <TaskList>
        <TaskListSummary done={9} total={7} />
      </TaskList>,
    );
    expect(screen.getByText("7 of 7 parts done")).toBeInTheDocument();
    expect(container.querySelector("[data-slot=task-list-bar-fill]")).toHaveStyle({
      width: "100%",
    });
    rerender(
      <TaskList items={[]}>
        <TaskListSummary />
      </TaskList>,
    );
    expect(screen.queryByText(/parts done/)).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("speaks other words, also some of them", () => {
    render(
      <TaskList
        items={parts}
        labels={{ done: "Fertig", summary: (done, total) => `${done} von ${total} fertig` }}
      >
        <TaskListSummary />
      </TaskList>,
    );
    expect(screen.getByText("1 von 4 fertig")).toBeInTheDocument();
    expect(link("Contact details")).toHaveAccessibleDescription("Fertig");
    expect(link("Costs")).toHaveAccessibleDescription("To do");
  });

  it("is an ordered list with numbers, and else none", () => {
    const { rerender } = render(<TaskList items={parts} />);
    expect(screen.getByRole("list").tagName).toBe("UL");
    rerender(<TaskList items={parts} numbered />);
    expect(screen.getByRole("list").tagName).toBe("OL");
  });

  it("follows a router's link", () => {
    render(
      <TaskList>
        <TaskListItem title="Costs" hint="In euros" render={<RouterLink to="/costs" />} />
      </TaskList>,
    );
    expect(link("Costs")).toHaveAttribute("href", "/app/costs");
    expect(link("Costs")).toHaveAttribute("data-router");
    expect(link("Costs")).toHaveAccessibleDescription("To do In euros");
  });

  it("hands on refs, classes and attributes", () => {
    const refs = [
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
    ] as const;
    render(
      <TaskList ref={refs[0]} className="mt-1" id="list">
        <TaskListSummary ref={refs[1]} className="mt-2" />
        <TaskListGroup ref={refs[2]} heading="About you" className="mt-3">
          <TaskListItem ref={refs[3]} title="Name" className="mt-4" id="name" />
        </TaskListGroup>
      </TaskList>,
    );
    expect(refs.map(({ current }) => current?.tagName)).toEqual(["DIV", "DIV", "SECTION", "LI"]);
    refs.forEach((ref, index) => {
      expect(ref.current).toHaveClass(`mt-${index + 1}`);
    });
    expect(refs[3].current).toHaveAttribute("id", "name");
  });

  it("is whole from the server, its count too", () => {
    const html = renderToString(
      <TaskList items={parts}>
        <TaskListSummary />
      </TaskList>,
    );
    expect(html).toContain("1 of 4 parts done");
    expect(html).toContain('href="/plan"');
  });
});
