import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type AllergenChoice, allergenCount } from "../../lib/allergen-facts.js";
import {
  AllergenFilter,
  type AllergenFilterProps,
  AllergenKey,
  AllergenMarks,
} from "./allergen-filter.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const chip = (name: string) => screen.getByRole("checkbox", { name });
const marks = () =>
  screen.getAllByRole("listitem").map((each) => each.textContent?.replaceAll("\u2068", ""));
const diets = [
  { id: "vegan", label: "Vegan" },
  { id: "halal", label: "Halal" },
];

const menu = [
  { contains: ["milk", "gluten"] },
  { contains: ["fish"], traces: ["milk"] },
  { contains: [], suits: ["vegan"] },
  undefined,
];

/** A page that shows how many dishes fit. */
function Menu(props: AllergenFilterProps) {
  const [choice, setChoice] = useState<AllergenChoice>(props.defaultValue ?? { without: [] });
  return (
    <AllergenFilter
      diets={diets}
      {...props}
      count={allergenCount(menu, choice)}
      onValueChange={(next) => {
        setChoice(next);
        props.onValueChange?.(next);
      }}
    />
  );
}

describe("AllergenFilter", () => {
  it("asks for the fourteen, and for diets where there are some", () => {
    const { rerender } = render(<AllergenFilter />);
    const group = screen.getByRole("group", { name: "Leave out" });
    expect(within(group).getAllByRole("checkbox")).toHaveLength(14);
    expect(screen.queryByRole("group", { name: "Diet" })).toBeNull();
    rerender(<AllergenFilter diets={diets} />);
    expect(
      within(screen.getByRole("group", { name: "Diet" })).getAllByRole("checkbox"),
    ).toHaveLength(2);
  });

  it("tells of each choice, and keeps the two lists apart", () => {
    const onValueChange = vi.fn();
    render(<AllergenFilter diets={diets} onValueChange={onValueChange} />);
    fireEvent.click(chip("Milk"));
    fireEvent.click(chip("Vegan"));
    fireEvent.click(chip("Nuts"));
    fireEvent.click(chip("Milk"));
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      { without: ["milk"], diets: [] },
      { without: ["milk"], diets: ["vegan"] },
      { without: ["milk", "nuts"], diets: ["vegan"] },
      { without: ["nuts"], diets: ["vegan"] },
    ]);
    expect(chip("Nuts")).toBeChecked();
    expect(chip("Milk")).not.toBeChecked();
  });

  it("leaves the choice to you when you control it", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <AllergenFilter value={{ without: ["fish"] }} onValueChange={onValueChange} />,
    );
    fireEvent.click(chip("Eggs"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ without: ["fish", "eggs"], diets: [] });
    expect(chip("Eggs")).not.toBeChecked();
    rerender(<AllergenFilter value={{ without: [] }} />);
    expect(chip("Fish")).not.toBeChecked();
  });

  it("clears both lists, and the focus stays in it", () => {
    const onValueChange = vi.fn();
    render(
      <AllergenFilter
        diets={diets}
        defaultValue={{ without: ["milk"], diets: ["halal"] }}
        onValueChange={onValueChange}
      />,
    );
    const clear = screen.getByRole("button", { name: "Clear" });
    clear.focus();
    fireEvent.click(clear);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ without: [], diets: [] });
    expect(chip("Gluten")).toHaveFocus();
    // Its place is kept, and nobody can reach it.
    expect(slot("allergen-filter-clear")).toHaveClass("invisible");
  });

  it("says how many fit, how many are hidden and how many say too little", () => {
    const { rerender } = render(<Menu mode="hide" />);
    expect(slot("allergen-filter-result")).toHaveTextContent(/^4 dishes$/);
    fireEvent.click(chip("Milk"));
    expect(slot("allergen-filter-result")).toHaveTextContent(
      "1 of 4 dishes fits, and 3 are hidden. 1 doesn't say enough to tell.",
    );
    rerender(<Menu mode="mark" />);
    expect(slot("allergen-filter-result")).toHaveTextContent(
      "1 of 4 dishes fits. 1 doesn't say enough to tell.",
    );
    const says = (count: { all: number; fit: number }, mode?: "hide") => {
      rerender(<AllergenFilter value={{ without: ["milk"] }} count={count} mode={mode} />);
      return slot("allergen-filter-result")?.textContent;
    };
    expect(says({ all: 1, fit: 0 }, "hide")).toBe("0 of 1 dish fit, and 1 is hidden.");
    expect(says({ all: 30, fit: 30 }, "hide")).toBe("30 of 30 dishes fit.");
    rerender(<AllergenFilter value={{ without: ["milk"] }} />);
    expect(slot("allergen-filter-result")).toBeNull();
  });

  it("reads the result out after a choice, and not when the page opens", () => {
    vi.useFakeTimers();
    render(<Menu defaultValue={{ without: ["fish"] }} />);
    const heard = () => {
      act(() => vi.advanceTimersByTime(700));
      return screen.getAllByRole("status").map((each) => each.textContent);
    };
    expect(heard().join("")).toBe("");
    fireEvent.click(chip("Milk"));
    expect(heard()).toContain("1 of 4 dishes fits. 1 doesn't say enough to tell.");
    vi.useRealTimers();
  });

  it("shows one that is chosen and gone from the list, as it still leaves dishes out", () => {
    render(<AllergenFilter defaultValue={{ without: ["kiwi"] }} />);
    expect(chip("kiwi")).toBeChecked();
    fireEvent.click(chip("kiwi"));
    expect(screen.queryByRole("checkbox", { name: "kiwi" })).toBeNull();
  });

  it("shows a chosen diet where the page names no diets, for the same reason", () => {
    const onValueChange = vi.fn();
    render(
      <AllergenFilter
        defaultValue={{ without: [], diets: ["vegan"] }}
        onValueChange={onValueChange}
      />,
    );
    const group = screen.getByRole("group", { name: "Diet" });
    fireEvent.click(within(group).getByRole("checkbox", { name: "vegan" }));
    expect(onValueChange).toHaveBeenCalledWith({ without: [], diets: [] });
    expect(screen.queryByRole("group", { name: "Diet" })).toBeNull();
  });

  it("is a list of checkboxes, too", () => {
    const onValueChange = vi.fn();
    render(<AllergenFilter view="list" onValueChange={onValueChange} />);
    fireEvent.click(chip("Celery"));
    expect(onValueChange).toHaveBeenCalledWith({ without: ["celery"], diets: [] });
    expect(screen.getByRole("group", { name: "Leave out" })).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("sends nothing with a form", () => {
    const { container } = render(
      <form>
        <AllergenFilter diets={diets} defaultValue={{ without: ["milk"], diets: ["vegan"] }} />
        <AllergenFilter view="list" defaultValue={{ without: ["milk"] }} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([]);
  });

  it("can be out of use, in your own words", () => {
    render(
      <AllergenFilter disabled labels={{ allergens: "Ohne" }} className="mine" data-testid="filter">
        <p>Ask us.</p>
      </AllergenFilter>,
    );
    expect(chip("Milk")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("group", { name: "Ohne" })).toBeInTheDocument();
    expect(screen.getByTestId("filter")).toHaveClass("mine");
    expect(slot("allergen-filter-note")).toHaveTextContent("Ask us.");
  });

  it("wakes up without a complaint", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (
      <StrictMode>
        <AllergenFilter
          diets={diets}
          defaultValue={{ without: ["milk"] }}
          count={{ all: 3, fit: 2 }}
        />
        <AllergenMarks contains={["milk"]} traces={["nuts"]} avoid={{ without: ["nuts"] }} />
      </StrictMode>
    );
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    act(() => {
      hydrateRoot(host, page);
    });
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
  });
});

describe("what is kept", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });
  const written = () => act(() => vi.advanceTimersByTime(500));

  it("comes back at the next visit, and the page hears of it once", () => {
    const first = render(<AllergenFilter storageKey="kept-1" />);
    expect(slot("allergen-filter-kept")).toHaveTextContent("Kept on this device only.");
    fireEvent.click(chip("Milk"));
    written();
    first.unmount();
    const onValueChange = vi.fn();
    render(<AllergenFilter storageKey="kept-1" onValueChange={onValueChange} />);
    expect(chip("Milk")).toBeChecked();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ without: ["milk"], diets: [] });
    fireEvent.click(chip("Fish"));
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("leaves nothing behind once it is cleared", () => {
    render(<AllergenFilter storageKey="kept-2" />);
    fireEvent.click(chip("Milk"));
    written();
    expect(localStorage.length).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    written();
    expect(localStorage.length).toBe(0);
  });

  it("starts empty with something stored that is no choice", () => {
    localStorage.setItem("kept-3", JSON.stringify({ value: ["milk"], at: Date.now() }));
    const onValueChange = vi.fn();
    render(<AllergenFilter storageKey="kept-3" onValueChange={onValueChange} />);
    expect(screen.queryAllByRole("checkbox", { checked: true })).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("is nothing without a name for it, nor where you control the choice", () => {
    render(
      <>
        <AllergenFilter />
        <AllergenFilter view="list" value={{ without: [] }} storageKey="kept-4" />
      </>,
    );
    for (const each of screen.getAllByRole("checkbox", { name: "Milk" })) fireEvent.click(each);
    written();
    expect(localStorage.length).toBe(0);
  });
});

describe("AllergenMarks", () => {
  it("tells what is in a dish from its traces, in the order of the list", () => {
    render(<AllergenMarks contains={["nuts", "gluten"]} traces={["celery", "nuts"]} />);
    expect(screen.getByRole("list", { name: "Allergens" })).toBeInTheDocument();
    expect(marks()).toEqual(["Gluten", "Nuts", "Traces of celery"]);
  });

  it("marks what the reader leaves out in words, too", () => {
    const dish = { contains: ["gluten", "milk"], traces: ["nuts"] };
    const avoid = { without: ["milk", "nuts"] };
    const { rerender } = render(<AllergenMarks {...dish} avoid={avoid} />);
    expect(marks()).toEqual([
      "Gluten",
      "Milk, you leave this out",
      "Traces of nuts, you leave this out",
    ]);
    rerender(<AllergenMarks {...dish} avoid={avoid} strict={false} />);
    expect(marks()[2]).toBe("Traces of nuts");
  });

  it("names each once, however often a list has it", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <AllergenMarks
        contains={["milk", "milk"]}
        traces={["nuts", "nuts", "milk"]}
        suits={["vegan", "vegan"]}
        diets={diets}
      />,
    );
    expect(marks()).toEqual(["Vegan", "Milk", "Traces of nuts"]);
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
  });

  it("says that nobody has said, and that there is none of them", () => {
    const { rerender } = render(<AllergenMarks />);
    expect(marks()).toEqual(["Allergens not stated"]);
    rerender(<AllergenMarks contains={null} traces={["milk"]} />);
    expect(marks()).toEqual(["Traces of milk", "Allergens not stated"]);
    rerender(<AllergenMarks contains={[]} />);
    expect(marks()).toEqual(["None of the 14 allergens"]);
    rerender(<AllergenMarks contains={[]} traces={["milk"]} />);
    expect(marks()).toEqual(["Traces of milk"]);
  });

  it("names the diets that a dish suits, and those that it doesn't", () => {
    const avoid = { without: [], diets: ["vegan"] };
    const { rerender } = render(<AllergenMarks contains={[]} suits={["vegan"]} diets={diets} />);
    expect(marks()).toEqual(["Vegan", "None of the 14 allergens"]);
    rerender(<AllergenMarks contains={["milk"]} suits={["halal"]} diets={diets} avoid={avoid} />);
    expect(marks()).toEqual(["Halal", "Not vegan, you leave this out", "Milk"]);
    rerender(<AllergenMarks contains={["milk"]} diets={diets} avoid={avoid} />);
    expect(marks()).toEqual(["Milk", "Diet not stated"]);
  });

  it("writes letters, and the words for a screen reader", () => {
    render(
      <>
        <AllergenMarks view="letters" contains={["milk"]} traces={["nuts"]} />
        <AllergenKey />
      </>,
    );
    const [milk, nuts] = screen.getAllByRole("listitem");
    expect(milk?.querySelector("[aria-hidden]")).toHaveTextContent("Mi");
    expect(milk?.querySelector(".sr-only")).toHaveTextContent("Milk");
    expect(nuts?.querySelector(".sr-only")).toHaveTextContent("Traces of nuts");
    expect(screen.getAllByRole("term")).toHaveLength(15);
    expect(screen.getAllByRole("definition")[6]).toHaveTextContent("Milk");
  });

  it("shows what it doesn't know, and warns while you develop", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<AllergenMarks contains={["almonds", "milk"]} />);
    render(<AllergenMarks contains={["almonds"]} />);
    expect(marks()).toEqual(["Milk", "almonds", "almonds"]);
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('"almonds" is none of the allergens'),
    );
    warn.mockRestore();
  });

  it("hands on refs, classes and props", () => {
    const list = createRef<HTMLElement>();
    const key = createRef<HTMLElement>();
    render(
      <>
        <AllergenMarks ref={list} contains={[]} className="mine" aria-label="In the soup" />
        <AllergenKey ref={key} traces={null} className="yours" />
      </>,
    );
    expect(list.current).toBe(screen.getByRole("list", { name: "In the soup" }));
    expect(list.current).toHaveClass("mine");
    expect(key.current).toHaveClass("yours");
    expect(screen.getAllByRole("term")).toHaveLength(14);
  });
});

it("has nothing that axe complains about", async () => {
  const { container } = render(
    <>
      <Menu defaultValue={{ without: ["milk"], diets: ["vegan"] }} />
      <AllergenMarks contains={["milk"]} traces={["nuts"]} avoid={{ without: ["milk"] }} />
      <AllergenMarks view="letters" contains={["milk"]} />
      <AllergenKey />
    </>,
  );
  await expectNoA11yViolations(container);
});
