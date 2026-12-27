import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, Fragment, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ProductFilterApplied,
  type ProductFilterAppliedProps,
  ProductFilterApply,
  ProductFilterClear,
  ProductFilterGroup,
  ProductFilterOption,
  type ProductFilterRange,
  type ProductFilterRangeControl,
  ProductFilters,
  type ProductFiltersChange,
  type ProductFiltersProps,
  type ProductFiltersValue,
} from "./product-filters.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const box = (name: string | RegExp) => screen.getByRole("checkbox", { name });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const names = () => slots("product-filter-name").map((each) => each.textContent);
const chips = () => slots("product-filter-chip").map((each) => each.textContent);

const euros = ([from, to]: ProductFilterRange) => `€${from ?? 0} to €${to ?? "any"}`;

const brands = ["Fernhill", "Norrvik", "Osterley", "Tideline"];

interface PageProps extends ProductFiltersProps {
  counts?: Record<string, number>;
  list?: readonly string[];
  applied?: Partial<ProductFilterAppliedProps>;
}

/** Two groups and a price, with the chips above. */
function Page({ counts = {}, list = brands, applied, children, ...props }: PageProps) {
  return (
    <ProductFilters {...props}>
      <ProductFilterApplied {...applied}>
        <ProductFilterClear />
      </ProductFilterApplied>
      <ProductFilterGroup name="brand" label="Brand">
        {list.map((name) => (
          <ProductFilterOption key={name} value={name.toLowerCase()} count={counts[name]}>
            {name}
          </ProductFilterOption>
        ))}
      </ProductFilterGroup>
      <ProductFilterGroup name="size" label="Size" look="chips">
        <ProductFilterOption value="s">S</ProductFilterOption>
        <ProductFilterOption value="m">M</ProductFilterOption>
      </ProductFilterGroup>
      <ProductFilterGroup name="price" label="Price" type="range" format={euros}>
        {(price) => <Slider {...price} />}
      </ProductFilterGroup>
      {children}
    </ProductFilters>
  );
}

/** What stands for a Range Filter. */
function Slider({ value, onValueChange, onValueCommitted, ...props }: ProductFilterRangeControl) {
  return (
    <fieldset {...props}>
      <output>{JSON.stringify(value)}</output>
      <button type="button" onClick={() => onValueChange([20, null])}>
        Drag
      </button>
      <button type="button" onClick={() => onValueCommitted([20, 80])}>
        Let go
      </button>
    </fieldset>
  );
}

type Report = (value: ProductFiltersValue, change: ProductFiltersChange) => void;

/** A page that keeps the filters itself. */
function Controlled({ start = {}, onValueChange, ...props }: PageProps & { start?: object }) {
  const [value, setValue] = useState<ProductFiltersValue>(start as ProductFiltersValue);
  return (
    <Page
      {...props}
      value={value}
      onValueChange={(next, change) => {
        setValue(next);
        onValueChange?.(next, change);
      }}
    />
  );
}

describe("what is chosen", () => {
  it("adds up in a group, in the order of the options, and says what has changed", () => {
    const report = vi.fn<Report>();
    render(<Controlled onValueChange={report} />);
    fireEvent.click(box("Osterley"));
    fireEvent.click(box("Fernhill"));
    fireEvent.click(box("M"));
    expect(report.mock.calls).toEqual([
      [{ brand: ["osterley"] }, { name: "brand", option: "osterley" }],
      [{ brand: ["fernhill", "osterley"] }, { name: "brand", option: "fernhill" }],
      [
        { brand: ["fernhill", "osterley"], size: ["m"] },
        { name: "size", option: "m" },
      ],
    ]);
    fireEvent.click(box("Osterley"));
    expect(report).toHaveBeenLastCalledWith(
      { brand: ["fernhill"], size: ["m"] },
      { name: "brand", option: "osterley" },
    );
    expect(box("Osterley")).not.toBeChecked();
  });

  it("keeps the choice itself without a value", () => {
    render(<Page defaultValue={{ brand: ["norrvik"] }} />);
    expect(box("Norrvik")).toBeChecked();
    fireEvent.click(box("Norrvik"));
    expect(box("Norrvik")).not.toBeChecked();
    expect(slot("product-filter-applied")).toBeNull();
  });

  it("is one of a group of one, where an option may stand for none", () => {
    const report = vi.fn<Report>();
    render(
      <ProductFilters onValueChange={report}>
        <ProductFilterGroup name="rating" label="Rating" type="single">
          <ProductFilterOption value="">Any</ProductFilterOption>
          <ProductFilterOption value="4">4 stars</ProductFilterOption>
          <ProductFilterOption value="3">3 stars</ProductFilterOption>
        </ProductFilterGroup>
      </ProductFilters>,
    );
    expect(screen.getByRole("radiogroup", { name: "Rating" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Any" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    fireEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(report).toHaveBeenLastCalledWith({ rating: ["3"] }, { name: "rating", option: "3" });
    fireEvent.click(screen.getByRole("radio", { name: "Any" }));
    expect(report).toHaveBeenLastCalledWith({ rating: [] }, { name: "rating", option: null });
    expect(slot("product-filter-chosen")).toBeNull();
  });

  it("takes one chip or swatch off when it is pressed again, or changes it for another", () => {
    const report = vi.fn<Report>();
    render(
      <ProductFilters onValueChange={report}>
        <ProductFilterGroup name="size" label="Size" type="single" look="chips">
          <ProductFilterOption value="s">S</ProductFilterOption>
          <ProductFilterOption value="m">M</ProductFilterOption>
        </ProductFilterGroup>
        <ProductFilterGroup name="colour" label="Colour" look="swatches">
          <ProductFilterOption value="moss" color="#5f7355">
            Moss
          </ProductFilterOption>
          <ProductFilterOption value="mixed" color={["#fff", "#000"]}>
            Mixed
          </ProductFilterOption>
        </ProductFilterGroup>
      </ProductFilters>,
    );
    fireEvent.click(box("S"));
    fireEvent.click(box("M"));
    expect(report).toHaveBeenLastCalledWith({ size: ["m"] }, { name: "size", option: "m" });
    fireEvent.click(box("M"));
    expect(report).toHaveBeenLastCalledWith({ size: [] }, { name: "size", option: "m" });
    fireEvent.click(box("Mixed"));
    fireEvent.click(box("Moss"));
    expect(report).toHaveBeenLastCalledWith(
      { size: [], colour: ["moss", "mixed"] },
      { name: "colour", option: "moss" },
    );
    expect(slots("product-filter-tick")).toHaveLength(2);
  });

  it("changes a range at the end of a drag, and follows the thumb until then", () => {
    const report = vi.fn<Report>();
    render(<Controlled onValueChange={report} />);
    expect(screen.getByRole("group", { name: "Price" })).toBeVisible();
    fireEvent.click(button("Drag"));
    expect(screen.getByText("[20,null]")).toBeVisible();
    expect(report).not.toHaveBeenCalled();
    fireEvent.click(button("Let go"));
    expect(report).toHaveBeenCalledWith({ price: [20, 80] }, { name: "price", option: null });
    expect(chips()).toEqual(["€20 to €80"]);
    fireEvent.click(button("Remove filter: €20 to €80"));
    expect(report).toHaveBeenLastCalledWith(
      { price: [null, null] },
      { name: "price", option: null },
    );
    expect(chips()).toEqual([]);
  });
});

describe("the options", () => {
  it("say how many products there are, and how many are chosen", () => {
    render(<Page counts={{ Fernhill: 1, Norrvik: 1204 }} defaultValue={{ brand: ["fernhill"] }} />);
    expect(box("Fernhill 1 product")).toBeChecked();
    expect(box("Norrvik 1,204 products")).toBeVisible();
    expect(screen.getByRole("group", { name: "Brand" })).toBeVisible();
    expect(button("Brand, 1 chosen")).toHaveAttribute("aria-expanded", "true");
  });

  it("keep their order when the counts change", () => {
    const { rerender } = render(<Page counts={{ Fernhill: 4, Norrvik: 9 }} />);
    expect(names()).toEqual(brands);
    rerender(<Page counts={{ Fernhill: 0, Norrvik: 1, Tideline: 30 }} />);
    expect(names()).toEqual(brands);
  });

  it("can't be put on where nothing is left, and taken off all the same", () => {
    const report = vi.fn<Report>();
    render(
      <Controlled
        start={{ brand: ["fernhill"] }}
        counts={{ Fernhill: 0, Norrvik: 0 }}
        onValueChange={report}
      />,
    );
    expect(box(/^Norrvik/)).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(box(/^Norrvik/));
    expect(report).not.toHaveBeenCalled();
    expect(box(/^Norrvik/)).not.toBeChecked();
    expect(box(/^Fernhill/)).not.toHaveAttribute("aria-disabled");
    fireEvent.click(box(/^Fernhill/));
    expect(report).toHaveBeenCalledWith({ brand: [] }, { name: "brand", option: "fernhill" });
  });

  it("fold after the first, but never one that is chosen", () => {
    const list = Array.from({ length: 12 }, (_, i) => `Brand ${i + 1}`);
    render(<Page list={list} defaultValue={{ brand: ["brand 11"] }} />);
    expect(names()).toEqual([...list.slice(0, 8), "Brand 11"]);
    // One that has been seen as chosen stays, or it would go from under the finger.
    fireEvent.click(box("Brand 11"));
    expect(names()).toContain("Brand 11");

    fireEvent.click(button("Show 3 more"));
    expect(names()).toEqual(list);
    expect(box("Brand 9")).toHaveFocus();
    const scroll = vi.fn();
    button("Show fewer").scrollIntoView = scroll;
    fireEvent.click(button("Show fewer"));
    expect(names()).toEqual(list.slice(0, 8));
    expect(scroll).toHaveBeenCalledWith({ block: "nearest" });
    expect(button("Show 4 more")).toHaveAttribute("aria-expanded", "false");
  });

  it("have no button in the place of a single one", () => {
    render(<Page list={Array.from({ length: 9 }, (_, i) => `Brand ${i + 1}`)} />);
    expect(names()).toHaveLength(9);
    expect(screen.queryByRole("button", { name: /more/ })).toBeNull();
  });

  it("stay as long as they are on, though they have left the data", () => {
    const { rerender } = render(<Page defaultValue={{ brand: ["tideline"] }} />);
    rerender(<Page list={["Fernhill", "Norrvik"]} />);
    expect(names()).toEqual(["Tideline", "Fernhill", "Norrvik"]);
    expect(chips()).toEqual(["Tideline"]);
    fireEvent.click(box("Tideline"));
    expect(names()).toEqual(["Fernhill", "Norrvik"]);
  });

  it("draw no group without any", () => {
    render(<Page list={[]} />);
    expect(screen.queryByText("Brand")).toBeNull();
    expect(screen.getByText("Size")).toBeVisible();
  });

  it("may stand in fragments, and with something else below them", () => {
    render(
      <ProductFilters defaultValue={{ room: ["hall"] }}>
        <ProductFilterApplied />
        <ProductFilterGroup name="room" label="Room">
          <Fragment key="rooms">
            <ProductFilterOption value="hall" text="Hall and stairs">
              <strong>Hall</strong>
            </ProductFilterOption>
            {[
              <ProductFilterOption key="bath" value="bath">
                Bath
              </ProductFilterOption>,
            ]}
          </Fragment>
          <p>Measured in our own rooms.</p>
        </ProductFilterGroup>
      </ProductFilters>,
    );
    expect(names()).toEqual(["Hall", "Bath"]);
    expect(chips()).toEqual(["Hall and stairs"]);
    expect(screen.getByText("Measured in our own rooms.")).toBeVisible();
  });
});

describe("the search in a group", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const list = ["Malmö Glas", "Oslo Ull", ...Array.from({ length: 20 }, (_, i) => `Brand ${i}`)];

  it("has the words of your language on the button that empties it", () => {
    render(<Page list={list} labels={{ clearSearch: "Suche leeren" }} />);
    const field = screen.getByRole("searchbox", { name: "Search in Brand" });
    fireEvent.change(field, { target: { value: "malmo" } });
    fireEvent.click(button("Suche leeren"));
    expect(field).toHaveValue("");
  });

  it("comes from 15 options on, and only filters what shows", () => {
    render(<Page list={list} defaultValue={{ brand: ["brand 15"] }} />);
    const field = screen.getByRole("searchbox", { name: "Search in Brand" });
    fireEvent.change(field, { target: { value: "malmo" } });
    expect(names()).toEqual(["Malmö Glas"]);
    expect(chips()).toEqual(["Brand 15"]);
    fireEvent.change(field, { target: { value: "nowhere" } });
    expect(names()).toEqual([]);
    expect(screen.getByText("Nothing matches “nowhere”.")).toBeVisible();
    fireEvent.change(field, { target: { value: "" } });
    expect(names()).toHaveLength(9);
    expect(box("Brand 15")).toBeChecked();
  });

  it("lets go of what was typed when so few are left that its field goes", () => {
    const { rerender } = render(<Page list={list} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "malmo" } });
    expect(names()).toEqual(["Malmö Glas"]);
    rerender(<Page list={list.slice(0, 3)} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(names()).toEqual(["Malmö Glas", "Oslo Ull", "Brand 0"]);
  });

  it("doesn't send a form around it", () => {
    render(<Page list={list} />);
    const field = screen.getByRole("searchbox");
    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(false);
  });
});

function Prices({ children, ...props }: ProductFiltersProps) {
  return (
    <ProductFilters {...props}>
      <ProductFilterApplied />
      {children}
    </ProductFilters>
  );
}
/** A group in a component of its own, whose words the filters can't see from outside. */
function Price({ sign }: { sign: string }) {
  return (
    <ProductFilterGroup
      name="price"
      label="Price"
      type="range"
      format={([, to]) => `Up to ${sign}${to}`}
    />
  );
}

describe("the chips", () => {
  it("move the focus to the next, then to the one before, then to the group", () => {
    render(<Page defaultValue={{ brand: ["fernhill", "norrvik", "osterley"] }} />);
    const press = (name: string) => {
      const chip = button(`Remove filter: ${name}`);
      chip.focus();
      fireEvent.click(chip);
    };
    press("Norrvik");
    expect(button("Remove filter: Osterley")).toHaveFocus();
    press("Osterley");
    expect(button("Remove filter: Fernhill")).toHaveFocus();
    press("Fernhill");
    expect(button("Brand")).toHaveFocus();
  });

  it("all go with Clear all, and with a group's own Clear only its own", () => {
    const report = vi.fn<Report>();
    render(
      <Page
        defaultValue={{ brand: ["fernhill"], size: ["s", "m"], price: [null, 80] }}
        onValueChange={report}
      >
        <ProductFilterClear name="size">No size</ProductFilterClear>
      </Page>,
    );
    expect(chips()).toEqual(["Fernhill", "S", "M", "€0 to €80"]);
    fireEvent.click(button("No size"));
    expect(report).toHaveBeenLastCalledWith(
      { brand: ["fernhill"], size: [], price: [null, 80] },
      { name: "size", option: null },
    );
    expect(screen.queryByRole("button", { name: "No size" })).toBeNull();
    button("Clear all").focus();
    fireEvent.click(button("Clear all"));
    expect(report).toHaveBeenLastCalledWith(
      { brand: [], size: [], price: [null, null] },
      { name: null, option: null },
    );
    expect(button("Brand")).toHaveFocus();
  });

  it("know the names of groups that aren't drawn, and take yours", () => {
    render(
      <ProductFilters
        locale="en-US"
        defaultValue={{ brand: ["fernhill"], stock: ["yes"], price: [5, null] }}
      >
        <ProductFilterApplied
          format={(name, value) => (name === "stock" ? `In stock: ${value}` : undefined)}
        />
        <Closed>
          <ProductFilterGroup name="brand" label="Brand">
            <ProductFilterOption value="fernhill">Fernhill</ProductFilterOption>
          </ProductFilterGroup>
        </Closed>
      </ProductFilters>,
    );
    expect(slots("product-filter-group")).toEqual([]);
    expect(chips()).toEqual(["Fernhill", "In stock: yes", "≥ 5"]);
  });

  it("write a range without a format in the numbers of the language", () => {
    const { rerender } = render(<Prices value={{ price: [null, 1200] }} locale="en-US" />);
    expect(chips()).toEqual(["≤ 1,200"]);
    rerender(<Prices value={{ price: [0, 1200] }} locale="de-DE" />);
    expect(chips()).toEqual(["0 – 1.200"]);
  });

  it("follow a format that changes in a component of the page's own", () => {
    const page = (sign: string) => (
      <Prices value={{ price: [null, 80] }}>
        <Price sign={sign} />
      </Prices>
    );
    const { rerender } = render(page("€"));
    expect(chips()).toEqual(["Up to €80"]);
    rerender(page("£"));
    expect(chips()).toEqual(["Up to £80"]);
  });

  it("learn the names from a group in a component of the page's own", () => {
    render(
      <ProductFilters defaultValue={{ brand: ["fernhill"] }}>
        <ProductFilterApplied />
        <Brands />
      </ProductFilters>,
    );
    expect(chips()).toEqual(["Fernhill & Co"]);
    // Drawn by a component within the group, it isn't drawn a second time.
    expect(names()).toEqual(["Moss"]);
  });

  it("have their names in the server's HTML, and React takes it over", () => {
    const page = <Page defaultValue={{ brand: ["fernhill"], price: [null, 80] }} />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    document.body.append(host);
    expect(chips()).toEqual(["Fernhill", "€0 to €80"]);
    const errors = vi.spyOn(console, "error");
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(host, page);
    });
    expect(errors).not.toHaveBeenCalled();
    act(() => root?.unmount());
    host.remove();
  });
});

/** A drawer that is closed. */
function Closed(_: { children: React.ReactNode }) {
  return null;
}

function Brands() {
  return (
    <>
      <ProductFilterGroup name="brand" label="Brand" open={false}>
        <ProductFilterOption value="fernhill">Fernhill & Co</ProductFilterOption>
      </ProductFilterGroup>
      <ProductFilterGroup name="brand-colour" label="Colour">
        <Moss />
      </ProductFilterGroup>
    </>
  );
}

const Moss = () => <ProductFilterOption value="moss">Moss</ProductFilterOption>;

describe("a draft", () => {
  it("waits for the button, and tells of each choice", () => {
    const report = vi.fn<Report>();
    const draft = vi.fn<Report>();
    render(
      <Page
        mode="apply"
        value={{ brand: ["fernhill"] }}
        onValueChange={report}
        onDraftChange={draft}
        results={48}
      >
        <ProductFilterApply />
      </Page>,
    );
    fireEvent.click(box("Norrvik"));
    expect(box("Norrvik")).toBeChecked();
    expect(chips()).toEqual(["Fernhill", "Norrvik"]);
    expect(draft).toHaveBeenCalledWith(
      { brand: ["fernhill", "norrvik"] },
      { name: "brand", option: "norrvik" },
    );
    expect(report).not.toHaveBeenCalled();
    fireEvent.click(button("Show 48 products"));
    expect(report.mock.calls).toEqual([
      [{ brand: ["fernhill", "norrvik"] }, { name: null, option: null }],
    ]);
  });

  it("is dropped when it isn't applied, and when the filters change elsewhere", () => {
    const { rerender } = render(<Page mode="apply" value={{ brand: ["fernhill"] }} />);
    fireEvent.click(box("Norrvik"));
    rerender(<Page mode="apply" value={{ brand: [] }} />);
    expect(chips()).toEqual([]);
    rerender(<Page key="opened again" mode="apply" value={{ brand: ["fernhill"] }} />);
    expect(chips()).toEqual(["Fernhill"]);
  });

  it("changes nothing when nothing was chosen, and says so when nothing is left", () => {
    const report = vi.fn<Report>();
    render(
      <Page mode="apply" onValueChange={report} results={0}>
        <ProductFilterApply />
      </Page>,
    );
    fireEvent.click(button("Nothing matches"));
    expect(report).not.toHaveBeenCalled();
  });
});

describe("for everybody", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("says the new number of products", async () => {
    const { rerender } = render(<Page results={48} />);
    const said = () => document.querySelector("[data-slot=product-filters] > [role=status]");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(said()).toBeEmptyDOMElement();
    rerender(<Page results={1} />);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(said()).toHaveTextContent("1 product");
  });

  it("takes other words", () => {
    render(
      <Page
        defaultValue={{ brand: ["fernhill"] }}
        labels={{ remove: (name, group) => `${group} ${name} entfernen`, clearAll: "Alle löschen" }}
      />,
    );
    expect(button("Brand Fernhill entfernen")).toBeVisible();
    expect(button("Alle löschen")).toBeVisible();
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(
      <StrictMode>
        <Page
          defaultValue={{ brand: ["fernhill"], price: [10, 80] }}
          counts={{ Fernhill: 3, Norrvik: 0 }}
        />
      </StrictMode>,
    );
    await expectNoA11yViolations(container);
  });

  it("passes on refs, classes and other props", () => {
    const refs = [
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
      createRef<HTMLUListElement>(),
    ] as const;
    render(
      <ProductFilters ref={refs[0]} id="filters" className="mt-1" defaultValue={{ a: ["b"] }}>
        <ProductFilterGroup ref={refs[1]} name="a" label="A" id="group" className="mt-2">
          <ProductFilterOption ref={refs[2]} value="b" id="option" className="mt-3">
            B
          </ProductFilterOption>
        </ProductFilterGroup>
        <ProductFilterApplied ref={refs[3]} id="chips" className="mt-4" />
      </ProductFilters>,
    );
    for (const [index, id] of ["filters", "group", "option", "chips"].entries()) {
      expect(refs[index]?.current).toBe(document.getElementById(id));
      expect(refs[index]?.current).toHaveClass(`mt-${index + 1}`);
    }
  });

  it("says where its parts belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ProductFilterClear />)).toThrow("must stand inside ProductFilters");
    expect(() =>
      render(
        <ProductFilters>
          <ProductFilterOption value="a">A</ProductFilterOption>
        </ProductFilters>,
      ),
    ).toThrow("must stand inside a ProductFilterGroup");
  });
});

let drawn = 0;
function Name({ children }: { children: string }) {
  drawn += 1;
  return children;
}

describe("a thousand options", () => {
  const many = Array.from({ length: 1000 }, (_, i) => `Brand ${i}`);

  it("are not all drawn again for a letter, or for a choice elsewhere", () => {
    drawn = 0;
    render(
      <ProductFilters>
        <ProductFilterGroup name="brand" label="Brand">
          {many.map((name) => (
            <ProductFilterOption key={name} value={name} text={name}>
              <Name>{name}</Name>
            </ProductFilterOption>
          ))}
        </ProductFilterGroup>
        <ProductFilterGroup name="size" label="Size">
          <ProductFilterOption value="s">S</ProductFilterOption>
        </ProductFilterGroup>
      </ProductFilters>,
    );
    expect(drawn).toBe(8);
    fireEvent.click(button("Show 992 more"));
    drawn = 0;
    const group = screen.getByRole("group", { name: "Brand" });
    fireEvent.change(within(group).getByRole("searchbox"), { target: { value: "b" } });
    expect(drawn).toBe(0);
    fireEvent.click(box("S"));
    expect(drawn).toBe(0);
  });

  it("stay as they are when one of them is chosen, though the page writes them anew", () => {
    const counts = Object.fromEntries(many.map((name, i) => [name, i + 1]));
    render(<Controlled list={many.slice(0, 200)} counts={counts} locale="en-US" />);
    fireEvent.click(button("Show 192 more"));
    const written = vi.spyOn(Intl, "NumberFormat");
    fireEvent.click(box(/^Brand 5 /));
    expect(box(/^Brand 5 /)).toBeChecked();
    // One for each option that is drawn, and a few for what else has numbers.
    expect(written.mock.calls.length).toBeLessThan(20);
    written.mockRestore();
  });
});
