import { act, render, screen, within } from "@testing-library/react";
import { type ComponentPropsWithRef, createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { IngredientList, NutritionTable, type NutritionValues } from "./nutrition-table.js";

const muesli: NutritionValues = {
  energyKj: 1549,
  energyKcal: 368,
  fat: "7.2",
  saturates: "1.1",
  carbohydrate: "58.7",
  sugars: "12.4",
  fibre: "8.9",
  protein: "10.8",
  salt: "0.02",
};

type Props = Partial<ComponentPropsWithRef<typeof NutritionTable>>;

const table = (props: Props = {}) => <NutritionTable locale="en-IE" values={muesli} {...props} />;

/** Text with plain spaces, and only what an eye sees. */
const seen = (element: Element) => {
  const copy = element.cloneNode(true) as Element;
  for (const heard of copy.querySelectorAll(".sr-only")) heard.remove();
  return copy.textContent?.replaceAll("\u00a0", " ").trim();
};
const heads = () => screen.getAllByRole("columnheader").map(seen);
const rows = () => screen.getAllByRole("rowheader").map(seen);
const rowOf = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name} `) });
const cells = (name: string) => within(rowOf(name)).getAllByRole("cell").map(seen);
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];

describe("NutritionTable", () => {
  it("lists what is in 100 g in the order of the European label, whatever the order of the values", () => {
    const { salt, fat, ...others } = muesli;
    render(table({ values: { salt, ...others, fat } }));
    expect(screen.getByRole("table", { name: "Nutrition information" })).toBeInTheDocument();
    expect(heads()).toEqual(["", "Per 100 g"]);
    expect(rows()).toEqual([
      "Energy",
      "Fat",
      "of which saturates",
      "Carbohydrate",
      "of which sugars",
      "Fibre",
      "Protein",
      "Salt",
    ]);
    expect(cells("Energy")).toEqual(["1,549 kJ 368 kcal"]);
    expect(cells("Carbohydrate")).toEqual(["58.7 g"]);
  });

  it("reckons the portion and rounds it by size", () => {
    render(table({ portion: { amount: 45 } }));
    expect(heads()).toEqual(["", "Per 100 g", "Per portion (45 g)"]);
    expect(cells("Energy")[1]).toBe("697 kJ 166 kcal");
    expect(cells("Fat")).toEqual(["7.2 g", "3.2 g"]);
    expect(cells("Carbohydrate")[1]).toBe("26 g");
    expect(cells("Salt")[1]).toBe("0.01 g");
  });

  it("leaves out a value that is missing, and says where null isn't given", () => {
    render(table({ values: { fat: "7.2", fibre: null, salt: 0 } }));
    expect(rows()).toEqual(["Fat", "Fibre", "Salt"]);
    expect(cells("Fibre")).toEqual(["Not given"]);
    expect(cells("Salt")).toEqual(["0 g"]);
  });

  it("keeps a small amount as it is in both columns, and says it in words", () => {
    render(table({ values: { fat: "<0.5" }, portion: { amount: 30 } }));
    expect(cells("Fat")).toEqual(["<0.5 g", "<0.5 g"]);
    expect(within(rowOf("Fat")).getAllByRole("cell")[0]).toHaveAccessibleName(
      /^less than 0\.5\sg$/,
    );
  });

  it("moves a limit up with a portion of more than 100", () => {
    render(table({ values: { fat: "<0.5" }, per: "ml", portion: { amount: 330 } }));
    expect(heads()).toEqual(["", "Per 100 ml", "Per portion (330 ml)"]);
    expect(cells("Fat")).toEqual(["<0.5 g", "<1.7 g"]);
  });

  it("reads a row with the one it is a part of", () => {
    const { rerender } = render(table());
    expect(screen.getByRole("rowheader", { name: "Fat, of which saturates" })).toBeInTheDocument();
    expect(
      screen.getByRole("rowheader", { name: "Carbohydrate, of which sugars" }),
    ).toBeInTheDocument();
    // Without that one it stands alone.
    rerender(table({ rows: ["sugars", "salt", "energy"] }));
    expect(rows()).toEqual(["Sugars", "Salt", "Energy"]);
    expect(screen.getByRole("rowheader", { name: "Sugars" })).toBeInTheDocument();
  });

  it("works out energy only when asked, and marks it", () => {
    const { energyKj: _, energyKcal: __, ...values } = muesli;
    const { rerender } = render(table({ values }));
    expect(rows()[0]).toBe("Fat");
    rerender(table({ values, estimate: true }));
    expect(cells("Energy")).toEqual(["≈ 1,519 kJ ≈ 361 kcal"]);
    expect(within(rowOf("Energy")).getByRole("cell")).toHaveAccessibleName(
      /^about 1,519\skJ about 361\skcal$/,
    );
    expect(screen.getByText("≈ Energy is worked out from the other values.")).toBeInTheDocument();
    // What you give is never replaced.
    rerender(table({ estimate: true }));
    expect(cells("Energy")).toEqual(["1,549 kJ 368 kcal"]);
    expect(slot("nutrition-table-note")).toBeNull();
  });

  it("shows the share of a day's intake that is in the portion", () => {
    render(table({ portion: { amount: 45 }, intake: true }));
    expect(heads()[3]).toBe("Reference intake (45 g)");
    expect(cells("Energy")[2]).toBe("8%");
    expect(cells("Salt")[2]).toBe("<1%");
    expect(within(rowOf("Fibre")).getAllByRole("cell")[2]).toHaveAccessibleName("None");
    expect(slot("nutrition-table-note")).toHaveTextContent(
      "Reference intake of an average adult (8,400 kJ / 2,000 kcal).",
    );
  });

  it("shows the share by 100 without a portion", () => {
    render(table({ intake: true }));
    expect(heads()[2]).toBe("Reference intake (100 g)");
    expect(cells("Fat")[1]).toBe("10%");
  });

  it("reckons the portion of the prepared food", () => {
    render(
      table({
        values: { fat: "1.0" },
        prepared: { values: { fat: "4.0" } },
        portion: { label: "Per bowl", amount: 250 },
      }),
    );
    expect(heads()).toEqual(["", "Per 100 g", "Per 100 g, prepared", "Per bowl (250 g)"]);
    expect(cells("Fat")).toEqual(["1.0 g", "4.0 g", "10 g"]);
  });

  it("writes the values of a portion as you give them, and reckons none beside them", () => {
    render(
      table({
        values: { fat: "7.2", salt: "0.02" },
        extras: [{ label: "Iron", value: 4, unit: "mg", share: 29 }],
        portion: { label: "With 125 ml of milk", amount: 45, values: { fat: "5.25" } },
        intake: true,
      }),
    );
    expect(cells("Fat")).toEqual(["7.2 g", "5.25 g", "8%"]);
    expect(cells("Salt").slice(0, 2)).toEqual(["0.02 g", "Not given"]);
    expect(cells("Iron")).toEqual(["4 mg", "Not given", "–"]);
  });

  it("gives a vitamin the share that belongs to the amount beside it", () => {
    const iron = { label: "Iron", unit: "mg", value: 4, share: 28 };
    const prepared = { values: { fat: "4.0" } };
    const { rerender } = render(
      table({
        intake: true,
        prepared,
        portion: { amount: 250 },
        extras: [iron, { ...iron, label: "Zinc", prepared: 2 }],
      }),
    );
    // Nothing is known of the iron in the prepared food, and so its share isn't either.
    expect(cells("Iron").slice(1)).toEqual(["Not given", "Not given", "–"]);
    expect(cells("Zinc").slice(1)).toEqual(["2 mg", "5 mg", "35%"]);

    rerender(table({ intake: true, prepared, extras: [{ ...iron, prepared: 2 }] }));
    expect(cells("Iron")).toEqual(["4 mg", "2 mg", "14%"]);

    const portion = { amount: 50, values: { fat: 5 } };
    rerender(table({ intake: true, portion, extras: [{ ...iron, portion: "<1" }] }));
    expect(cells("Iron")).toEqual(["4 mg", "<1 mg", "<7%"]);
  });

  it("lists vitamins below, two of one name too", () => {
    render(
      table({
        portion: { amount: 30 },
        intake: true,
        extras: [
          { label: "Vitamin B12", value: 2.5, unit: "µg", share: 100 },
          { label: "Iron", value: "14", unit: "mg", share: 100 },
          { label: "Iron", value: null, unit: "mg" },
        ],
      }),
    );
    expect(rows().slice(-3)).toEqual(["Vitamin B12", "Iron", "Iron"]);
    expect(cells("Vitamin B12")).toEqual(["2.5 µg", "0.75 µg", "30%"]);
    const [, second] = screen.getAllByRole("row", { name: /^Iron/ });
    expect(
      within(second as HTMLElement)
        .getAllByRole("cell")
        .map(seen),
    ).toEqual(["Not given", "Not given", "–"]);
  });

  it("has no column for a portion without an amount", () => {
    const { rerender } = render(table({ portion: { amount: 0 } }));
    expect(heads()).toHaveLength(2);
    rerender(table({ portion: { amount: "a few" } }));
    expect(heads()).toHaveLength(2);
    rerender(table({ values: {} }));
    expect(screen.queryAllByRole("rowheader")).toHaveLength(0);
  });

  it("draws the five of the front as tiles, for the portion", () => {
    render(table({ variant: "tiles", portion: { label: "Per bowl", amount: 45 }, intake: true }));
    const group = screen.getByRole("group", {
      name: /^Nutrition information Per bowl \(45\sg\)$/,
    });
    expect(within(group).getAllByRole("term").map(seen)).toEqual([
      "Energy",
      "Fat",
      "Saturates",
      "Sugars",
      "Salt",
    ]);
    expect(slots("nutrition-tile-figure").map(seen)).toEqual([
      "697 kJ 166 kcal",
      "3.2 g",
      "0.5 g",
      "5.6 g",
      "0.01 g",
    ]);
    expect(slots("nutrition-tile-share")[0]).toHaveTextContent("8% of the reference intake");
  });

  it("writes numbers and words for another language", () => {
    render(
      table({
        locale: "de-DE",
        portion: { amount: 45 },
        labels: {
          caption: "Nährwerte",
          nutrients: { saturates: "gesättigte Fettsäuren" },
          ofWhich: (name) => `davon ${name}`,
          hundred: (unit) => `Je 100 ${unit}`,
          portion: "Je Portion",
        },
      }),
    );
    expect(screen.getByRole("table", { name: "Nährwerte" })).toBeInTheDocument();
    expect(heads()).toEqual(["", "Je 100 g", "Je Portion (45 g)"]);
    expect(rows()[2]).toBe("davon gesättigte Fettsäuren");
    expect(cells("Fat")).toEqual(["7,2 g", "3,2 g"]);
    // What isn't given keeps its English word.
    expect(rows()[3]).toBe("Carbohydrate");
  });

  it("passes on refs, classes and props, and can be another element", () => {
    const ref = createRef<HTMLElement>();
    render(
      table({
        ref,
        id: "muesli",
        className: "gap-6",
        render: <section aria-label="Muesli" />,
        children: <p>The salt is there by nature.</p>,
      }),
    );
    expect(ref.current).toBe(screen.getByRole("region", { name: "Muesli" }));
    expect(ref.current).toHaveClass("gap-6");
    expect(ref.current).not.toHaveClass("gap-3");
    expect(ref.current).toHaveAttribute("id", "muesli");
    expect(ref.current?.lastElementChild).toHaveTextContent("The salt is there by nature.");
  });

  it("wakes up without a complaint", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (
      <>
        <NutritionTable values={muesli} portion={{ amount: 45 }} intake />
        <NutritionTable values={muesli} variant="tiles" />
        <IngredientList items="Oats, **milk**" />
      </>
    );
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page);
    expect(box.querySelector("table")).not.toBeNull();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(box, page);
    });
    expect(error).not.toHaveBeenCalled();
    act(() => root?.unmount());
    box.remove();
    error.mockRestore();
  });

  it("has nothing that axe complains about", async () => {
    const { container } = render(
      <>
        {table({ portion: { amount: 45 }, intake: true })}
        {table({ variant: "tiles", intake: true })}
        <IngredientList items="Oats, **milk**" headingLevel={2} />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});

describe("IngredientList", () => {
  const chocolate = {
    name: "chocolate",
    percent: "12.5",
    items: [
      { name: "sugar" },
      { name: "emulsifier", items: [{ name: "soya lecithin", allergen: true }] },
    ],
  };

  it("writes the ingredients with their shares and brackets", () => {
    render(
      <IngredientList
        locale="en-IE"
        items={[{ name: "Oats", percent: 48, allergen: true }, chocolate, { name: "salt" }]}
      />,
    );
    expect(slot("ingredient-list-items")).toHaveTextContent(
      "Oats 48%, chocolate 12.5% (sugar, emulsifier (soya lecithin)), salt",
    );
    expect(slots("ingredient-allergen").map((each) => each.tagName)).toEqual(["STRONG", "STRONG"]);
  });

  it("writes a percentage that is a limit or a word as it is meant", () => {
    render(
      <IngredientList
        locale="de"
        items={[
          { name: "Hafer", percent: "48.5" },
          { name: "Salz", percent: "<2" },
          { name: "Gewürze", percent: "in Spuren" },
          { name: "Wasser", percent: "" },
        ]}
      />,
    );
    expect(slot("ingredient-list-items")?.textContent.replaceAll("\u00a0", " ")).toBe(
      "Hafer 48,5 %, Salz <2 %, Gewürze in Spuren, Wasser",
    );
  });

  it("names the allergens in words as well as in bold", () => {
    const { rerender } = render(
      <IngredientList items={[{ name: "Milk", allergen: true }, chocolate, { name: "oil" }]} />,
    );
    const sentence = screen.getByText("Contains: Milk, soya lecithin.");
    expect(sentence).toHaveClass("sr-only");
    rerender(<IngredientList items={[chocolate]} contains={["soya"]} mayContain={["nuts"]} />);
    expect(screen.getByText("Contains: soya.")).not.toHaveClass("sr-only");
    expect(screen.getByText("May contain: nuts.")).toBeInTheDocument();
  });

  it("reads allergens out of a text, each once, and shows no HTML from it", () => {
    render(<IngredientList items="**Wheat** flour, <b>oil</b>, **milk**, malt from **wheat**" />);
    expect(slots("ingredient-allergen").map((each) => each.textContent)).toEqual([
      "Wheat",
      "milk",
      "wheat",
    ]);
    expect(screen.getByText("Contains: Wheat, milk.")).toBeInTheDocument();
    expect(slot("ingredient-list-items")).toHaveTextContent("<b>oil</b>");
    expect(document.querySelector("b")).toBeNull();
  });

  it("says nothing of allergens where there are none", () => {
    render(<IngredientList items={[{ name: "Water" }]} mayContain={[]} />);
    expect(slot("ingredient-list-contains")).toBeNull();
    expect(slot("ingredient-list-may-contain")).toBeNull();
  });

  it("takes a title, a heading, a separator, a ref and a class", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <IngredientList
        ref={ref}
        className="text-base"
        title="What is in it"
        headingLevel={3}
        items={[{ name: "Reis" }, { name: "Salz" }]}
        labels={{ separator: "; " }}
      />,
    );
    expect(screen.getByRole("heading", { level: 3, name: "What is in it" })).toBeInTheDocument();
    expect(slot("ingredient-list-items")).toHaveTextContent("Reis; Salz");
    expect(ref.current).toHaveClass("text-base");
    rerender(<IngredientList items="Rice" title={null} />);
    expect(slot("ingredient-list-title")).toBeNull();
    rerender(<IngredientList items="Rice" />);
    expect(slot("ingredient-list-title")).toHaveTextContent("Ingredients");
  });
});
