import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Avatar, AvatarFallback, AvatarGroup, type AvatarGroupPerson } from "./avatar.js";
import { AvatarGroupMore } from "./avatar-group.js";

const names = [
  "Ana López",
  "Ben Okafor",
  "Chloé Martin",
  "Dev Patel",
  "Elif Yılmaz",
  "Finn Berg",
  "Grace Kim",
  "Hugo Silva",
  "Ines Costa",
];
const crew: AvatarGroupPerson[] = names.map((name) => ({ name }));

const slots = (root: ParentNode, slot: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`),
];
const items = () => screen.getAllByRole("listitem");
/** What is read of each, in order. The initials are hidden. */
const read = () =>
  items().map((item) => item.querySelector("[data-slot=avatar-group-name]")?.textContent);

const face = (letters: string, more?: ReactNode) => (
  <Avatar key={letters}>
    <AvatarFallback>{letters}</AvatarFallback>
    {more}
  </Avatar>
);

describe("AvatarGroup without its new props", () => {
  it("draws the children and nothing around them, as it always did", () => {
    const { container } = render(
      <AvatarGroup className="gap-4" aria-label="Crew">
        {face("AL")}
        {face("BO")}
      </AvatarGroup>,
    );
    const group = container.firstElementChild as HTMLElement;
    expect([...group.children].map((child) => child.getAttribute("data-slot"))).toEqual([
      "avatar",
      "avatar",
    ]);
    expect(group.getAttributeNames().sort()).toEqual(["aria-label", "class", "data-slot"]);
    expect(group.className).toContain("ring-background");
    expect(group.className).not.toContain("mask");
  });

  it("stays in the page while it is empty", () => {
    const { container } = render(<AvatarGroup />);
    expect(slots(container, "avatar-group")).toHaveLength(1);
  });
});

describe("AvatarGroup", () => {
  it("shows as many as the limit says, and a number for the rest", () => {
    render(<AvatarGroup label="Crew" people={crew} max={5} />);
    expect(screen.getByRole("list", { name: "Crew" })).toBeInTheDocument();
    expect(read()).toEqual([...names.slice(0, 5), "4 more people"]);
    expect(screen.getByText("+4")).toBeInTheDocument();
  });

  it("shows everybody without a limit, and no number", () => {
    render(<AvatarGroup people={crew} />);
    expect(read()).toEqual(names);
  });

  it("never says +1: the one who is left has that place", () => {
    const { rerender } = render(<AvatarGroup people={crew} max={8} />);
    expect(read()).toEqual(names);
    rerender(<AvatarGroup people={crew} max={7} />);
    expect(read()).toEqual([...names.slice(0, 7), "2 more people"]);
    rerender(<AvatarGroup people={crew.slice(0, 1)} max={0} />);
    expect(read()).toEqual([names[0]]);
  });

  it("counts people who aren't loaded, and draws a person for a single one", () => {
    const { container, rerender } = render(
      <AvatarGroup people={crew.slice(0, 3)} total={128} max={5} />,
    );
    expect(read()).toEqual([...names.slice(0, 3), "125 more people"]);
    expect(screen.getByText("+125")).toBeInTheDocument();

    rerender(<AvatarGroup people={crew.slice(0, 3)} total={4} />);
    expect(read()).toEqual([...names.slice(0, 3), "1 more person"]);
    expect(container.textContent).not.toContain("+1");
    expect(slots(container, "avatar-person")).toHaveLength(1);
  });

  it.each([
    ["a total that is too low", { total: 2 }, 9],
    ["a limit below zero", { max: -3 }, 1],
    ["a limit with a fraction", { max: 3.9 }, 4],
    ["no number as a limit", { max: Number.NaN }, 9],
    ["no number as a total", { total: Number.NaN }, 9],
  ])("takes %s for what it can mean", (_, props, entries) => {
    render(<AvatarGroup people={crew} {...props} />);
    expect(items()).toHaveLength(entries);
  });

  it("draws nothing for nobody, or the words that were given", () => {
    const { container, rerender } = render(<AvatarGroup label="Crew" people={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<AvatarGroup label="Crew" people={[]} emptyLabel="Nobody yet" />);
    expect(screen.getByText("Nobody yet")).toHaveAttribute("data-slot", "avatar-group");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("limits children of one's own too, and gives them its size", () => {
    const { container } = render(
      <AvatarGroup max={2} size="lg" shape="square" more={<AvatarGroupMore />}>
        {["AL", "BO", "CM", "DP"].map((letters) => face(letters))}
      </AvatarGroup>,
    );
    expect(slots(container, "avatar").map((one) => one.textContent)).toEqual(["AL", "BO", "+2"]);
    for (const one of slots(container, "avatar")) {
      expect(one).toHaveAttribute("data-size", "lg");
      expect(one).toHaveAttribute("data-shape", "square");
    }
    // Without a name or people it is no list: what the children are, only the page knows.
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("leaves an avatar the size and the shape it has of its own", () => {
    const { container } = render(
      <AvatarGroup size="sm" shape="square">
        <Avatar size="xl" shape="circle" />
        <Avatar />
      </AvatarGroup>,
    );
    expect(
      slots(container, "avatar").map(({ dataset: { size, shape } }) => `${size} ${shape}`),
    ).toEqual(["xl circle", "sm square"]);
  });

  it("makes a link of a person with an address, and of nobody else", () => {
    render(<AvatarGroup people={[{ name: "Ana López", href: "/people/ana" }, crew[1] ?? never]} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Ana López" })).toHaveAttribute("href", "/people/ana");
  });

  it("keeps the pictures of the others when somebody is put before them", () => {
    const twins = [{ name: "Ana López" }, { name: "Ana López" }, { name: "Ben Okafor" }];
    const { container, rerender } = render(<AvatarGroup people={twins} />);
    const before = slots(container, "avatar");
    rerender(<AvatarGroup people={[{ name: "Chloé Martin" }, ...twins]} />);
    expect(slots(container, "avatar").slice(1)).toEqual(before);
  });

  it("draws what stands for the rest itself, or leaves it out", () => {
    const more = vi.fn(({ count, total }: { count: number; total: number }) => (
      <i>{`${count} of ${total}`}</i>
    ));
    const { rerender } = render(<AvatarGroup people={crew} max={4} more={more} />);
    expect(screen.getByText("5 of 9").closest("[role=listitem]")).not.toBeNull();
    expect(more.mock.lastCall?.[0]).toEqual({ count: 5, total: 9, people: crew });
    rerender(<AvatarGroup people={crew} max={4} more={null} />);
    expect(items()).toHaveLength(4);
  });

  it("says the words it is given", () => {
    render(<AvatarGroup people={crew} max={4} moreLabel={(count) => `${count} weitere`} />);
    expect(read().at(-1)).toBe("5 weitere");
  });

  it("draws only those it shows of a thousand", () => {
    const thousand = Array.from({ length: 1000 }, (_, at) => ({ name: `Person ${at}` }));
    const { container } = render(<AvatarGroup people={thousand} max={3} />);
    expect(slots(container, "avatar")).toHaveLength(4);
    expect(screen.getByText("+997")).toBeInTheDocument();
  });

  it("forwards ref, className and the rest of the props", () => {
    const ref = createRef<HTMLElement>();
    render(<AvatarGroup ref={ref} people={crew} className="gap-4" id="crew" role="group" />);
    expect(ref.current).toHaveClass("gap-4");
    expect(ref.current).toHaveAttribute("id", "crew");
    expect(ref.current).toHaveAttribute("role", "group");
  });

  it("server-renders the names", () => {
    const html = renderToString(<AvatarGroup label="Crew" people={crew} max={2} />);
    expect(html).toContain("Ana López");
    expect(html).toContain("7 more people");
  });

  it("has no axe violations", async () => {
    render(
      <AvatarGroup
        label="Crew"
        max={3}
        people={crew.map((person) => ({ ...person, href: "/people" }))}
        more={<AvatarGroupMore />}
      />,
    );
    await expectNoA11yViolations(document.body);
  });
});

describe("AvatarGroupMore", () => {
  const user = () => userEvent.setup();

  it("opens a list of everybody, named after the group", async () => {
    render(<AvatarGroup label="Crew" people={crew} max={5} more={<AvatarGroupMore />} />);
    const button = screen.getByRole("button", { name: "4 more people" });
    expect(button).toHaveTextContent("+4");
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user().click(button);
    const dialog = await screen.findByRole("dialog", { name: "Crew" });
    expect(
      within(dialog)
        .getAllByRole("listitem")
        .map((row) => row.querySelector("[data-slot=avatar-name-text]")?.textContent),
    ).toEqual(names);
  });

  it("is the one Tab stop of a group without links", async () => {
    render(
      <>
        <AvatarGroup people={crew} max={5} more={<AvatarGroupMore />} />
        <button type="button">After</button>
      </>,
    );
    const { tab } = user();
    await tab();
    expect(screen.getByRole("button", { name: "4 more people" })).toHaveFocus();
    await tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("ends the list with how many it can't name", async () => {
    const onOpenChange = vi.fn();
    const group = (people: AvatarGroupPerson[]) => (
      <AvatarGroup
        people={people}
        total={12}
        max={2}
        more={<AvatarGroupMore onOpenChange={onOpenChange} />}
      />
    );
    const { rerender } = render(group(crew.slice(0, 3)));
    await user().click(screen.getByRole("button", { name: "10 more people" }));
    const dialog = await screen.findByRole("dialog", { name: "People" });
    expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
    expect(within(dialog).getByText("9 more people")).toBeInTheDocument();
    // The app loads them while the list is open.
    rerender(group(crew));
    expect(within(dialog).getByText("Ines Costa")).toBeInTheDocument();
    expect(within(dialog).getByText("3 more people")).toBeInTheDocument();
  });

  it("is a plain number while there is nobody to name", () => {
    const { container } = render(
      <AvatarGroup max={2} total={40} more={<AvatarGroupMore />}>
        {["AL", "BO", "CM"].map((letters) => face(letters))}
      </AvatarGroup>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(slots(container, "avatar-group-more")[0]).toHaveTextContent("+3838 more people");
  });

  it("stands at the end of avatars of one's own, without any group's help", async () => {
    const ref = createRef<HTMLElement>();
    render(
      <AvatarGroup>
        {face("AL")}
        <AvatarGroupMore
          ref={ref}
          count={8}
          people={crew}
          listLabel="Reviewers"
          moreLabel={(count) => `and ${count} others`}
          className="opacity-50"
          size="sm"
        >
          …
        </AvatarGroupMore>
      </AvatarGroup>,
    );
    const button = screen.getByRole("button", { name: "and 8 others" });
    expect(ref.current).toBe(button);
    expect(button).toHaveClass("opacity-50");
    expect(button).toHaveTextContent("…");
    expect(slots(button, "avatar")[0]).toHaveAttribute("data-size", "sm");
    await user().click(button);
    expect(await screen.findByRole("dialog", { name: "Reviewers" })).toBeInTheDocument();
  });

  it("draws a long list bit by bit, so that not all pictures load at once", async () => {
    const thousand = Array.from({ length: 120 }, (_, at) => ({ name: `Person ${at}` }));
    render(<AvatarGroup people={thousand} max={3} more={<AvatarGroupMore defaultOpen />} />);
    const dialog = await screen.findByRole("dialog");
    const rows = () => within(dialog).getAllByRole("listitem").length;
    expect(rows()).toBe(50);
    const body = slots(dialog, "popover-body")[0] ?? never;
    // jsdom knows no heights: this is the end of what is there.
    act(() => void fireEvent.scroll(body));
    await waitFor(() => expect(rows()).toBe(100));
    act(() => void fireEvent.scroll(body));
    await waitFor(() => expect(rows()).toBe(120));
  });
});

const never = undefined as never;
