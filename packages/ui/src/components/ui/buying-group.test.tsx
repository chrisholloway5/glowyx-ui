import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { BuyingGroup, type BuyingGroupProps, type BuyingPerson } from "./buying-group.js";

const parts = [
  { id: "decides", label: "Decides", needed: true },
  { id: "pays", label: "Pays", needed: true },
  { id: "uses", label: "Uses" },
];
const lin: BuyingPerson = {
  id: "lin",
  name: "Lin Berg",
  title: "Head baker",
  part: "uses",
  stance: "unknown",
  tie: { with: "Ana", strength: "strong", last: "2026-05-03T10:00:00Z" },
  href: "/lin",
};
const mo: BuyingPerson = {
  id: "mo",
  name: "Mo Hart",
  part: "decides",
  stance: "against",
  tie: { with: "Ben", strength: "some" },
};
const group = (more: Partial<BuyingGroupProps> & { ref?: Ref<never> } = {}) => (
  <BuyingGroup
    people={[lin, mo]}
    parts={parts}
    locale="en-US"
    now="2026-05-10T10:00:00Z"
    {...more}
  />
);
const said = () => screen.queryAllByRole("status").map((node) => node.textContent);
const stance = (name = "Lin Berg") =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: `Stance of ${name}` });
const part = (name = "Lin Berg") =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: `Part of ${name}` });
const names = () =>
  [...document.querySelectorAll("[data-slot=buying-group-person] [data-part=name]")].map(
    (node) => node.textContent,
  );
const later = () => {
  let yes!: () => void;
  let no!: (error?: unknown) => void;
  const promise = new Promise<void>((resolve, reject) => {
    yes = resolve;
    no = reject;
  });
  return { promise, yes, no };
};

describe("BuyingGroup", () => {
  it("lists people under their part, in the order of the parts", () => {
    render(group());
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Decides",
      "Pays",
      "Uses",
    ]);
    expect(screen.getByRole("list", { name: "Uses" })).toHaveTextContent("Lin Berg");
    expect(names()).toEqual(["Mo Hart", "Lin Berg"]);
    expect(screen.getByRole("link", { name: "Lin Berg" })).toHaveAttribute("href", "/lin");
  });

  it("says who knows them and when they last talked", () => {
    render(group({ people: [lin, mo, { ...mo, id: "x", tie: undefined }] }));
    expect(screen.getByText("Knows Ana well", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Knows Ben a little")).toBeInTheDocument();
    expect(screen.getByText("Nobody of us knows them")).toBeInTheDocument();
    expect(document.querySelector("time")).toHaveTextContent("May 3");
  });

  it("says nobody of us knows them for a tie of none", () => {
    render(group({ people: [{ ...mo, tie: { with: "Ben", strength: "none" } }] }));
    expect(screen.getByText("Nobody of us knows them")).toBeInTheDocument();
  });

  it("puts someone with two parts twice, and someone of no known part under Other", () => {
    render(group({ people: [lin, { ...lin, part: "pays" }, { ...mo, part: "?" }] }));
    expect(names()).toEqual(["Lin Berg", "Lin Berg", "Mo Hart"]);
    expect(screen.getByRole("list", { name: "Other" })).toHaveTextContent("Mo Hart");
  });

  it("says which needed part has nobody, and asks for one", async () => {
    const onAdd = vi.fn();
    render(group({ onAdd }));
    expect(screen.getByText("Nobody known who pays")).toBeInTheDocument();
    expect(screen.queryByText("Nobody known who uses")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Add somebody who pays" }));
    expect(onAdd).toHaveBeenCalledWith("pays");
  });

  it("has no button to add without a handler, and no selects without one to change", () => {
    render(group());
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("shows one list in the order of the parts, with what is missing above", () => {
    render(group({ view: "list" }));
    expect(names()).toEqual(["Mo Hart", "Lin Berg"]);
    expect(screen.getByRole("heading", { name: "Missing" })).toBeInTheDocument();
    expect(screen.getByText("Nobody known who pays")).toBeInTheDocument();
  });

  it("asks only for the parts that are needed, and marks a part that is on its way", async () => {
    const answer = later();
    render(group({ people: [mo], onChange: () => answer.promise }));
    expect(screen.queryByText(/Uses/, { selector: "[data-slot*=missing] *" })).toBeNull();
    await userEvent.selectOptions(part("Mo Hart"), "uses");
    expect(part("Mo Hart")).toHaveAttribute("aria-busy", "true");
    expect(stance("Mo Hart")).not.toHaveAttribute("aria-busy");
    await act(async () => answer.yes());
    expect(part("Mo Hart")).not.toHaveAttribute("aria-busy");
  });

  it("tells unknown from neutral, by word and icon", () => {
    render(group({ people: [lin, { ...mo, stance: "neutral" }] }));
    const badges = [...document.querySelectorAll("[data-slot=buying-group-stance]")];
    expect(badges.map((badge) => badge.textContent)).toEqual(["Neutral", "Unknown"]);
    const [a, b] = badges.map((badge) => badge.querySelector("svg")?.getAttribute("class"));
    expect(a).not.toBe(b);
  });

  it("changes a stance, shows it at once, and lets the app's answer rule", async () => {
    const answer = later();
    const onChange = vi.fn(() => answer.promise);
    render(group({ onChange }));
    await userEvent.selectOptions(stance(), "for");
    expect(onChange).toHaveBeenCalledWith("lin", { stance: "for" }, { part: "uses" });
    expect(stance().value).toBe("for");
    expect(stance()).toHaveAttribute("aria-busy", "true");
    await act(async () => answer.yes());
    // The app kept the old one.
    expect(stance().value).toBe("unknown");
    expect(stance()).not.toHaveAttribute("aria-busy");
  });

  it("takes a refused change back, and says why once", async () => {
    render(group({ onChange: () => Promise.reject(new Error("Locked.")) }));
    await userEvent.selectOptions(stance(), "for");
    expect(await screen.findByText("Lin Berg: Locked.", { selector: "p" })).toBeInTheDocument();
    expect(stance().value).toBe("unknown");
    await waitFor(() => expect(said()).toContain("Lin Berg: Locked."));
    expect(said().filter((text) => text === "Lin Berg: Locked.")).toHaveLength(1);
  });

  it("says a refusal without a reason in its own words, and forgets it on the next try", async () => {
    let fail = true;
    render(group({ onChange: () => (fail ? Promise.reject() : later().promise) }));
    await userEvent.selectOptions(stance(), "for");
    await screen.findByText("Lin Berg: The change could not be saved.", { selector: "p" });
    fail = false;
    await userEvent.selectOptions(stance(), "neutral");
    expect(screen.queryByText(/could not be saved/, { selector: "p" })).toBeNull();
  });

  it("doesn't let an older answer undo a newer choice", async () => {
    const answers = [later(), later(), later()];
    let call = 0;
    render(group({ onChange: () => answers[call++]?.promise }));
    await userEvent.selectOptions(stance(), "for");
    await userEvent.selectOptions(stance(), "neutral");
    await act(async () => answers[0]?.no(new Error("Old.")));
    expect(stance().value).toBe("neutral");
    expect(screen.queryByText(/Old/, { selector: "p" })).toBeNull();
    await userEvent.selectOptions(stance(), "against");
    await act(async () => answers[1]?.yes());
    expect(stance().value).toBe("against");
  });

  it("forgets what was waited for when the customer changes", async () => {
    const answer = later();
    const view = render(group({ onChange: () => answer.promise, resetKey: 1 }));
    await userEvent.selectOptions(stance(), "for");
    view.rerender(group({ onChange: () => answer.promise, resetKey: 2 }));
    expect(stance().value).toBe("unknown");
    await act(async () => answer.no(new Error("Late.")));
    expect(screen.queryByText(/Late/)).toBeNull();
  });

  it("forgets what was refused when the customer changes", async () => {
    const onChange = () => Promise.reject(new Error("Locked."));
    const view = render(group({ onChange, resetKey: 1 }));
    await userEvent.selectOptions(stance(), "for");
    await screen.findByText("Lin Berg: Locked.", { selector: "p" });
    view.rerender(group({ onChange, resetKey: 2 }));
    expect(screen.queryByText("Lin Berg: Locked.", { selector: "p" })).toBeNull();
  });

  it("keeps the focus on the same select when a person moves to another part", async () => {
    const view = render(group({ onChange: () => {} }));
    act(() => part().focus());
    view.rerender(group({ onChange: () => {}, people: [{ ...lin, part: "pays" }, mo] }));
    expect(part()).toHaveFocus();
    act(() => screen.getByRole("link", { name: "Lin Berg" }).focus());
    view.rerender(group({ onChange: () => {}, people: [{ ...lin, part: "decides" }, mo] }));
    expect(screen.getByRole("link", { name: "Lin Berg" })).toHaveFocus();
  });

  it("moves the person when the part is chosen, while it is on its way", async () => {
    render(group({ onChange: () => later().promise }));
    await userEvent.selectOptions(part(), "pays");
    expect(screen.getByRole("list", { name: "Pays" })).toHaveTextContent("Lin Berg");
    expect(part()).toHaveFocus();
  });

  it("goes to the next person's name when one goes, and says what is missing now", async () => {
    const view = render(group({ onChange: () => {} }));
    act(() => stance("Mo Hart").focus());
    view.rerender(group({ onChange: () => {}, people: [lin] }));
    expect(
      screen
        .getByText("Lin Berg", { selector: "[data-part=name] bdi, bdi" })
        .closest("[data-part=name]"),
    ).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Nobody known who decides"));
    view.rerender(group({ onChange: () => {}, people: [lin, mo] }));
    await waitFor(() => expect(said()).toContain("Somebody who decides is known now"));
  });

  it("goes to the piece when nobody is left", () => {
    const view = render(group({ onChange: () => {} }));
    act(() => stance().focus());
    view.rerender(group({ onChange: () => {}, people: [] }));
    expect(document.querySelector("[data-slot=buying-group]")).toHaveFocus();
  });

  it("says nothing of another customer's missing parts", async () => {
    const view = render(group({ resetKey: 1 }));
    view.rerender(group({ resetKey: 2, people: [lin] }));
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(said().join("")).toBe("");
  });

  it("keeps the app's handlers and name, and speaks another language", () => {
    const onFocus = vi.fn();
    const { container } = render(
      group({
        onFocus,
        "aria-label": "Mine",
        labels: { nobody: (name) => `Niemand: ${name}`, neutral: "Neutral!" },
      }),
    );
    fireEvent.focus(screen.getByRole("link"));
    expect(onFocus).toHaveBeenCalled();
    expect(container.firstElementChild).toHaveAttribute("aria-label", "Mine");
    expect(screen.getByText("Niemand: Pays")).toBeInTheDocument();
  });

  it("keeps a title of capitals in the sentence", () => {
    render(group({ parts: [{ id: "it", label: "IT runs", needed: true }], people: [] }));
    expect(screen.getByText("Nobody known who IT runs")).toBeInTheDocument();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(group({ ref, className: "opacity-50" }));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(group({ onChange: () => {} }))).toContain("Lin Berg");
  });

  it("has no axe violations", async () => {
    const { container } = render(group({ onChange: () => {}, onAdd: () => {} }));
    await expectNoA11yViolations(container);
    expect(within(container).getByRole("list", { name: "Uses" })).toBeInTheDocument();
  });
});

describe("BuyingGroup, while something else happens", () => {
  const twice = [{ ...lin, part: "decides" }, lin, mo];
  const nth = (kind: "Stance" | "Part", at: number) =>
    screen.getAllByRole("combobox", { name: `${kind} of Lin Berg` })[at] as HTMLSelectElement;

  it("stays with the same one of two parts of a person", async () => {
    const onChange = () => {};
    const view = render(group({ onChange, people: twice }));
    act(() => nth("Part", 1).focus());
    // Lin's other part is under Decides, before this one.
    await userEvent.selectOptions(nth("Part", 1), "pays");
    view.rerender(
      group({ onChange, people: [{ ...lin, part: "decides" }, { ...lin, part: "pays" }, mo] }),
    );
    expect(nth("Part", 1)).toHaveFocus();
    expect(nth("Part", 1).value).toBe("pays");
  });

  it("goes to whoever has come when the button to add them goes", () => {
    const onAdd = () => {};
    const view = render(group({ onAdd, onChange: () => {} }));
    act(() => screen.getByRole("button", { name: "Add somebody who pays" }).focus());
    const noor = { id: "noor", name: "Noor Aziz", part: "pays", stance: "unknown" } as const;
    view.rerender(group({ onAdd, onChange: () => {}, people: [lin, mo, noor] }));
    expect(screen.getByText("Noor Aziz").closest("[data-part=name]")).toHaveFocus();
  });

  it("says why a change of part was refused, and not that somebody is known now", async () => {
    const answer = later();
    render(group({ onChange: () => answer.promise }));
    await userEvent.selectOptions(part("Mo Hart"), "uses");
    await act(() => new Promise((done) => setTimeout(done, 700)));
    // It isn't so yet.
    expect(said()).not.toContain("Nobody known who decides");
    await act(async () => answer.no(new Error("Locked.")));
    expect(part("Mo Hart")).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Mo Hart: Locked."));
  });

  it("keeps the focus on a part that the app takes over later", async () => {
    const onChange = () => Promise.resolve();
    const view = render(group({ onChange, people: twice }));
    act(() => nth("Part", 1).focus());
    await userEvent.selectOptions(nth("Part", 1), "pays");
    // Saved, and not yet in what the app gives.
    await waitFor(() => expect(nth("Part", 1).value).toBe("uses"));
    expect(nth("Part", 1)).toHaveFocus();
    act(() => nth("Stance", 0).focus());
    view.rerender(group({ onChange, people: [{ ...lin, part: "pays" }, mo] }));
    // The one with the focus has gone: Lin's other one takes it.
    expect(stance()).toHaveFocus();
  });

  it("names its lists though the id of a part has a space in it", () => {
    render(
      group({
        parts: [{ id: "signs off", label: "Signs off" }],
        people: [{ ...mo, part: "signs off" }],
      }),
    );
    expect(screen.getByRole("list", { name: "Signs off" })).toHaveTextContent("Mo Hart");
  });
});
