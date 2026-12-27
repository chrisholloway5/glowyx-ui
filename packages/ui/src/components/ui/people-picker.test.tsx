import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { PeoplePicker, type PeoplePickerDetails, type PickerPerson } from "./people-picker.js";

const ana: PickerPerson = { id: "ana", name: "Ana Silva", role: "Designer" };
const ben: PickerPerson = {
  id: "ben",
  name: "Ben Okoro",
  role: "Engineer",
  away: { until: "2027-05-03" },
};
const cleo: PickerPerson = { id: "cleo", name: "Cleo Marin", guest: true };
const design: PickerPerson = { id: "design", name: "Design", members: [ana] };
const me: PickerPerson = { id: "me", name: "Mo Haddad" };
const all = [ana, ben, cleo, design];

const found = async ({ query }: AsyncOptionsRequest): Promise<AsyncOptionsPage<PickerPerson>> => ({
  items: all.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase())),
});
const shared = {
  load: found,
  delay: 0,
  locale: "en-GB",
  "aria-label": "People",
} as const;

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "People" });
const names = () =>
  screen.queryAllByRole("option").map((option) => option.getAttribute("aria-label"));
const option = (name: string) => screen.getByRole("option", { name });
const open = async () => {
  await userEvent.click(input());
  await waitFor(() => expect(screen.getAllByRole("option").length).toBeGreaterThan(2));
};
const chips = () =>
  [...document.querySelectorAll("[data-slot=multi-select-chip-label]")].map((c) => c.textContent);
const highlighted = () =>
  document.querySelector("[role=option][data-highlighted]")?.getAttribute("aria-label");
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((one) => one.textContent).join(" ");
const dataOf = () => [...new FormData(screen.getByRole<HTMLFormElement>("form"))];

/** An IntersectionObserver for which all it watches is in view. Gives what it has watched. */
function seeAll(): Element[] {
  const watched: Element[] = [];
  class Observer {
    constructor(private call: (entries: { isIntersecting: boolean }[]) => void) {}
    observe(element: Element) {
      watched.push(element);
      queueMicrotask(() => this.call([{ isIntersecting: true }]));
    }
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  return watched;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PeoplePicker", () => {
  it("reads name, role, the day somebody is away and that they are a guest", async () => {
    render(<PeoplePicker {...shared} />);
    await open();
    expect(names()).toEqual([
      "Ana Silva, Designer",
      "Ben Okoro, Engineer, away until 3 May",
      "Cleo Marin, guest",
      "Design, 1 person, closed",
    ]);
    expect(within(option("Cleo Marin, guest")).getByText("Guest")).toBeInTheDocument();
  });

  it("offers oneself first as Me, until the list is opened again", async () => {
    render(<PeoplePicker {...shared} multiple self={me} />);
    await open();
    expect(names()[0]).toBe("Me, Mo Haddad");
    await userEvent.click(option("Me, Mo Haddad"));
    expect(chips()).toEqual(["Mo Haddad"]);
    expect(option("Me, Mo Haddad")).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(names()).toEqual([]));
    await open();
    expect(names()).not.toContain("Me, Mo Haddad");
  });

  it("takes nobody else with a second press where Me stood", async () => {
    render(<PeoplePicker {...shared} multiple self={me} />);
    await open();
    await userEvent.click(option("Me, Mo Haddad"));
    await userEvent.click(screen.getAllByRole("option")[0] as Element);
    expect(chips()).toEqual([]);
    await userEvent.keyboard("{Enter}{Enter}{Enter}");
    expect(chips()).toEqual(["Mo Haddad"]);
  });

  it("shows those chosen lately first, and each person only once", async () => {
    render(<PeoplePicker {...shared} recent={[ben]} />);
    await open();
    expect(screen.getByText("Chosen lately")).toBeInTheDocument();
    expect(names()).toHaveLength(4);
    expect(names()[0]).toBe("Ben Okoro, Engineer, away until 3 May");
    await userEvent.keyboard("cleo");
    await waitFor(() => expect(names()).toEqual(["Cleo Marin, guest"]));
    expect(screen.queryByText("Chosen lately")).toBeNull();
  });

  it("opens a team with Right and closes it with Left", async () => {
    render(<PeoplePicker {...shared} multiple load={async () => ({ items: [design, ben] })} />);
    await userEvent.click(input());
    await waitFor(() => expect(names()).toHaveLength(2));
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("{ArrowRight}");
    expect(names()).toEqual([
      "Design, 1 person, open",
      "Ana Silva, Designer",
      "Ben Okoro, Engineer, away until 3 May",
    ]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(names()).toHaveLength(2);
  });

  it("opens a team at a press on its arrow too, and takes nobody with it", async () => {
    const onValueChange = vi.fn();
    render(<PeoplePicker {...shared} multiple onValueChange={onValueChange} />);
    await open();
    const twist = () =>
      option(names().find((name) => name?.startsWith("Design")) as string).querySelector(
        "[data-slot=people-picker-twist]",
      ) as Element;
    await userEvent.click(twist());
    expect(names()).toContain("Design, 1 person, open");
    expect(input()).toHaveFocus();
    await userEvent.click(twist());
    expect(names()).toContain("Design, 1 person, closed");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows the people of a team though they stand in the list or in another team too", async () => {
    const both = { id: "web", name: "Web", members: [ana, cleo] };
    render(
      <PeoplePicker {...shared} multiple load={async () => ({ items: [ana, design, both] })} />,
    );
    await open();
    await userEvent.hover(option("Web, 2 people, closed"));
    await userEvent.keyboard("{ArrowRight}");
    await userEvent.hover(option("Design, 1 person, closed"));
    await userEvent.keyboard("{ArrowRight}");
    expect(names()).toEqual([
      "Ana Silva, Designer",
      "Design, 1 person, open",
      "Ana Silva, Designer",
      "Web, 2 people, open",
      "Ana Silva, Designer",
      "Cleo Marin, guest",
    ]);
    // Three rows and one person.
    await userEvent.click(screen.getAllByRole("option")[2] as Element);
    expect(chips()).toEqual(["Ana Silva"]);
    expect(screen.getAllByRole("option", { selected: true })).toHaveLength(3);
    // Left closes the team that this row stands in, and the highlight goes to it.
    await userEvent.keyboard("{ArrowLeft}");
    expect(highlighted()).toBe("Design, 1 person, closed");
    expect(names()).toContain("Web, 2 people, open");
  });

  it("opens a team that stands in a team", async () => {
    const all = { id: "all", name: "Product", members: [design] };
    render(<PeoplePicker {...shared} multiple load={async () => ({ items: [all] })} />);
    await userEvent.click(input());
    await userEvent.hover(await screen.findByRole("option"));
    await userEvent.keyboard("{ArrowRight}{ArrowDown}{ArrowRight}{ArrowDown}");
    expect(highlighted()).toBe("Ana Silva, Designer");
    expect(option("Ana Silva, Designer")).toHaveClass("ps-12");
    await userEvent.keyboard("{ArrowLeft}");
    expect(names()).toEqual(["Product, 1 person, open", "Design, 1 person, closed"]);
    expect(option("Design, 1 person, closed")).toHaveClass("ps-7");
  });

  it("puts a member who was chosen before first, and not as if in a team", async () => {
    render(<PeoplePicker {...shared} multiple load={async () => ({ items: [ben, design] })} />);
    await userEvent.click(input());
    await userEvent.hover(await screen.findByRole("option", { name: /^Design/ }));
    await userEvent.keyboard("{ArrowRight}");
    await userEvent.click(option("Ana Silva, Designer"));
    expect(option("Ana Silva, Designer")).toHaveClass("ps-7");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(names()).toEqual([]));
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(names()[0]).toBe("Ana Silva, Designer"));
    expect(names()).toHaveLength(3);
    expect(option("Ana Silva, Designer")).not.toHaveClass("ps-7");
  });

  it("swaps the arrows from right to left", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <PeoplePicker {...shared} load={async () => ({ items: [design, ben] })} />
      </div>,
    );
    await userEvent.click(input());
    await waitFor(() => expect(names()).toHaveLength(2));
    input().style.direction = "rtl";
    await userEvent.keyboard("{ArrowDown}{ArrowLeft}");
    expect(names()).toHaveLength(3);
  });

  it("takes a team whole, or only opens it", async () => {
    const onValueChange = vi.fn();
    const first = render(<PeoplePicker {...shared} multiple onValueChange={onValueChange} />);
    await open();
    await userEvent.click(option("Design, 1 person, closed"));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(["design"]);
    first.unmount();
    onValueChange.mockClear();
    render(<PeoplePicker {...shared} teams="open" onValueChange={onValueChange} />);
    await open();
    await userEvent.click(option("Design, 1 person, closed"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(names().at(-1)).toBe("Ana Silva, Designer");
  });

  it("says in which team a person is who is chosen with it, and counts them once", async () => {
    render(<PeoplePicker {...shared} multiple max={2} knownPeople={all} />);
    await open();
    await userEvent.click(option("Design, 1 person, closed"));
    await userEvent.click(option("Ana Silva, Designer"));
    expect(chips()).toEqual(["Design", "Ana Silva, in Design"]);
    // Two chips, one count: there is room for another, and nobody hears that it is full.
    await waitFor(() => expect(said()).toContain("Ana Silva added"));
    expect(said()).not.toContain("at most");
    await userEvent.click(option("Ben Okoro, Engineer, away until 3 May"));
    expect(chips()).toHaveLength(3);
    expect(screen.getByText("You can choose 2 at most.")).toBeInTheDocument();
    expect(option("Cleo Marin, guest")).toHaveAttribute("aria-disabled", "true");
    await waitFor(() => expect(said()).toContain("You can choose 2 at most."));
  });

  it("says once below the field that a guest is from outside", async () => {
    render(<PeoplePicker {...shared} multiple />);
    await open();
    expect(document.querySelector("[data-slot=people-picker-guest-note]")).toBeNull();
    await userEvent.click(option("Cleo Marin, guest"));
    expect(document.querySelectorAll("[data-slot=people-picker-guest-note]")).toHaveLength(1);
    await waitFor(() => expect(said()).toContain("Guests are from outside"));
  });

  it("says it of a team with a guest in it too, and in the words that it is given", async () => {
    const mixed = { id: "mixed", name: "Mixed", members: [ana, cleo] };
    render(
      <PeoplePicker
        {...shared}
        multiple
        load={async () => ({ items: [cleo, mixed] })}
        labels={{ guest: "Extern", guestNote: "Von außerhalb." }}
      />,
    );
    await userEvent.click(input());
    expect(await screen.findByRole("option", { name: "Cleo Marin, extern" })).toBeInTheDocument();
    await userEvent.click(option("Mixed, 2 people, closed"));
    expect(screen.getByText("Von außerhalb.")).toBeInTheDocument();
  });

  it("posts the ids of a form, and goes back at a reset", async () => {
    render(
      <form aria-label="Task">
        <PeoplePicker {...shared} multiple name="who" defaultValue={["ben"]} knownPeople={all} />
        <button type="reset">Reset</button>
      </form>,
    );
    expect(chips()).toEqual(["Ben Okoro"]);
    await open();
    await userEvent.click(option("Ana Silva, Designer"));
    expect(dataOf()).toEqual([
      ["who", "ben"],
      ["who", "ana"],
    ]);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(dataOf()).toEqual([["who", "ben"]]));
  });

  it("gives one id and the person, and can be refused", async () => {
    const onValueChange = vi.fn((_: unknown, details: PeoplePickerDetails) => {
      if (details.people[0]?.id === "ben") details.cancel();
    });
    render(<PeoplePicker {...shared} onValueChange={onValueChange} />);
    await open();
    await userEvent.click(option("Ben Okoro, Engineer, away until 3 May"));
    expect(input()).toHaveValue("");
    await open();
    await userEvent.click(option("Ana Silva, Designer"));
    expect(input()).toHaveValue("Ana Silva");
    expect(onValueChange.mock.calls[1]?.[0]).toBe("ana");
    expect(onValueChange.mock.calls[1]?.[1]).toMatchObject({ reason: "choose", people: [ana] });
  });

  it("moves the focus to the next chip when the middle one is removed", async () => {
    render(
      <PeoplePicker {...shared} multiple knownPeople={all} defaultValue={["ana", "ben", "cleo"]} />,
    );
    const button = screen.getByRole("button", { name: "Remove Ben Okoro", hidden: true });
    button.focus();
    await userEvent.keyboard("{Delete}");
    expect(chips()).toEqual(["Ana Silva", "Cleo Marin"]);
    expect(document.activeElement).toHaveAttribute("aria-label", "Remove Cleo Marin");
  });

  it("shows an id until the name has come", async () => {
    render(<PeoplePicker {...shared} multiple defaultValue={["ana"]} />);
    expect(chips()).toEqual(["ana"]);
    await open();
    expect(chips()).toEqual(["Ana Silva"]);
  });

  it("shows the name in the field once knownPeople or load has brought it", async () => {
    const tree = (known: PickerPerson[]) => (
      <PeoplePicker {...shared} defaultValue="ana" knownPeople={known} />
    );
    const { rerender, unmount } = render(tree([]));
    expect(input()).toHaveValue("ana");
    rerender(tree([ana]));
    await waitFor(() => expect(input()).toHaveValue("Ana Silva"));
    unmount();
    render(tree([]));
    await open();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(input()).toHaveValue("Ana Silva"));
  });

  it("loads page after page while the last option is in view, also after an empty one", async () => {
    const watched = seeAll();
    const pages: AsyncOptionsPage<PickerPerson>[] = [
      { items: [], cursor: "1" },
      { items: [ana, ben], cursor: "2" },
      { items: [ana], cursor: "3" },
      { items: [cleo] },
    ];
    const load = vi.fn(
      async ({ cursor }: AsyncOptionsRequest) => pages[Number(cursor ?? 0)] ?? { items: [] },
    );
    render(<PeoplePicker {...shared} multiple recent={[me]} load={load} />);
    await userEvent.click(input());
    await waitFor(() => expect(names()).toHaveLength(4));
    expect(load).toHaveBeenCalledTimes(4);
    // A group is as long as all its options, and so always in view.
    expect(watched.every((element) => element.matches("[role=option]"))).toBe(true);
  });

  it("goes through the options with Down after a page has failed, and then to Try again", async () => {
    seeAll();
    const load = async ({ cursor }: AsyncOptionsRequest) => {
      if (cursor) throw new Error("offline");
      return { items: [ana, ben], cursor: "1" };
    };
    render(<PeoplePicker {...shared} multiple load={load} onError={() => {}} />);
    await userEvent.click(input());
    const retry = await screen.findByRole("button", { name: "Try again" });
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(highlighted()).toBe("Ben Okoro, Engineer, away until 3 May");
    expect(input()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(retry).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(input()).toHaveFocus();
  });

  it("drops an answer that comes after the next one", async () => {
    const answers: ((items: PickerPerson[]) => void)[] = [];
    render(
      <PeoplePicker
        {...shared}
        load={() => new Promise((resolve) => answers.push((items) => resolve({ items })))}
      />,
    );
    await userEvent.click(input());
    await userEvent.keyboard("a");
    await waitFor(() => expect(answers).toHaveLength(2));
    await act(async () => answers[1]?.([ana]));
    await act(async () => answers[0]?.([ben]));
    expect(names()).toEqual(["Ana Silva, Designer"]);
  });

  it("says nothing of an old question that fails after the next one", async () => {
    const onError = vi.fn();
    const fails: ((error: Error) => void)[] = [];
    const load = ({ query }: AsyncOptionsRequest) =>
      query === "a"
        ? Promise.resolve({ items: [ana] })
        : new Promise<never>((_, reject) => fails.push(reject));
    render(<PeoplePicker {...shared} load={load} onError={onError} />);
    await userEvent.click(input());
    await userEvent.keyboard("a");
    await waitFor(() => expect(names()).toHaveLength(1));
    await act(async () => fails[0]?.(new Error("late")));
    expect(onError).not.toHaveBeenCalled();
    expect(names()).toHaveLength(1);
  });

  it("says when nobody is found, and offers to try again after a failure", async () => {
    let fails = true;
    render(
      <PeoplePicker
        {...shared}
        onError={() => {}}
        load={async (request) => {
          if (fails) throw new Error("offline");
          return found(request);
        }}
      />,
    );
    await userEvent.click(input());
    const retry = await screen.findByRole("button", { name: "Try again" });
    fails = false;
    await userEvent.click(retry);
    await waitFor(() => expect(names()).toHaveLength(4));
    await userEvent.keyboard("zzz");
    await waitFor(() => expect(screen.getByText("Nobody found")).toBeInTheDocument());
  });

  it("draws the open list a few times at most for each key, with a hundred chosen", async () => {
    const many = Array.from({ length: 100 }, (_, at) => ({ id: `p${at}`, name: `Person ${at}` }));
    const option = vi.fn(({ name }: { name: string }) => name);
    render(
      <PeoplePicker
        {...shared}
        multiple
        delay={10_000}
        knownPeople={many}
        defaultValue={many.map(({ id }) => id)}
        load={async () => ({ items: many.slice(0, 20) })}
        labels={{ option }}
      />,
    );
    await userEvent.click(input());
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(20));
    option.mockClear();
    await userEvent.keyboard("x");
    // At most twice each of the twenty rows: the hundred chips ask for no row.
    expect(option.mock.calls.length).toBeLessThanOrEqual(40);
  });

  it("passes className to the frame, the ref and other props to the input", () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <PeoplePicker {...shared} ref={ref} className="opacity-50" data-test="x" />,
    );
    expect(ref.current).toBe(input());
    expect(ref.current).toHaveAttribute("data-test", "x");
    expect(container.querySelector("[data-slot=combobox-frame]")).toHaveClass("opacity-50");
  });

  it("renders on a server and hydrates", async () => {
    const tree = <PeoplePicker {...shared} multiple knownPeople={all} defaultValue={["ben"]} />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(tree);
    document.body.append(host);
    const error = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(host, <StrictMode>{tree}</StrictMode>));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
    error.mockRestore();
  });

  it("has no axe violations, closed and open", async () => {
    render(<PeoplePicker {...shared} multiple self={me} recent={[ben]} knownPeople={all} />);
    await expectNoA11yViolations(document.body);
    await open();
    await expectNoA11yViolations(document.body);
    fireEvent.keyDown(input(), { key: "Escape" });
  });
});
