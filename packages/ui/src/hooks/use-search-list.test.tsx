import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useSearchList } from "./use-search-list.js";

interface Town {
  name: string;
  alias?: string;
}

const towns: readonly Town[] = [
  { name: "Lisbon" },
  { name: "Bristol" },
  { name: "Lisboa" },
  { name: "Lisben" },
];

const byName = (town: Town) => town.name;

interface Props {
  query: string;
  items: readonly Town[];
  text: (town: Town) => string | readonly string[];
}

function watch(initial: Partial<Pick<Props, "items" | "text">> = {}) {
  return renderHook(
    ({ query, items, text }: Props) => useSearchList(items, { text, search: query }),
    {
      initialProps: { query: "", items: initial.items ?? towns, text: initial.text ?? byName },
    },
  );
}

const names = (hits: readonly { item: Town }[]) => hits.map(({ item }) => item.name);

function Probe() {
  const { hits } = useSearchList(towns, { text: byName, search: "lis" });
  return <p>{hits.length}</p>;
}

describe("useSearchList", () => {
  it("gives all items in their order without a search", () => {
    const { result } = watch();
    expect(
      result.current.hits.map(({ item, index, marks }) => ({ item: item.name, index, marks })),
    ).toEqual([
      { item: "Lisbon", index: 0, marks: [] },
      { item: "Bristol", index: 1, marks: [] },
      { item: "Lisboa", index: 2, marks: [] },
      { item: "Lisben", index: 3, marks: [] },
    ]);
  });

  it("ignores capitals and accents, and marks the letters that fit", () => {
    const items: readonly Town[] = [{ name: "Zürich" }, { name: "Lisbon" }];
    const { result, rerender } = watch({ items });
    // Capitals make no difference, and the accent on ü is not counted.
    rerender({ query: "ZURICH", items, text: byName });
    expect(names(result.current.hits)).toEqual(["Zürich"]);
    expect(result.current.hits[0]?.marks).toEqual([[0, 6]]);
    rerender({ query: "zürich", items, text: byName });
    expect(names(result.current.hits)).toEqual(["Zürich"]);
    // The marks point at the letters that fit, in the text as it is written.
    rerender({ query: "LIS", items: towns, text: byName });
    expect(result.current.hits[0]?.marks).toEqual([[0, 3]]);
  });

  it("puts the beginning before the inside, and both before a slip", () => {
    const items: readonly Town[] = [{ name: "Lisbon" }, { name: "Palisbon" }, { name: "Lisboa" }];
    const { result, rerender } = watch({ items });
    // "Lisbon" is the whole text, "Palisbon" has it inside, and "Lisboa" only fits with a slip.
    rerender({ query: "lisbon", items, text: byName });
    expect(names(result.current.hits)).toEqual(["Lisbon", "Palisbon", "Lisboa"]);
    expect(result.current.hits[2]?.marks).toEqual([]);
  });

  it("forgives a slip only from four letters on", () => {
    const { result, rerender } = watch({ items: [{ name: "Ba" }] });
    rerender({ query: "baa", items: [{ name: "Ba" }], text: byName });
    // Three letters: one slip is not enough, and "baa" is not in "Ba".
    expect(result.current.hits).toEqual([]);
    rerender({ query: "baaa", items: [{ name: "Baa" }], text: byName });
    // Four letters: one letter more is a slip, and the hit comes without marks.
    expect(names(result.current.hits)).toEqual(["Baa"]);
    expect(result.current.hits[0]?.marks).toEqual([]);
  });

  it("needs every word of the search to fit", () => {
    const items: readonly Town[] = [{ name: "New York" }, { name: "Newark" }];
    const { result, rerender } = watch({ items });
    rerender({ query: "new prague", items, text: byName });
    expect(result.current.hits).toEqual([]);
    rerender({ query: "new york", items, text: byName });
    expect(names(result.current.hits)).toEqual(["New York"]);
  });

  it("gives back at most limit hits", () => {
    const many = Array.from({ length: 60 }, (_, at) => ({ name: `Town ${at}` }));
    const { result } = renderHook(() => useSearchList(many, { text: byName }));
    expect(result.current.hits).toHaveLength(50);
    const { result: few } = renderHook(() => useSearchList(many, { text: byName, limit: 3 }));
    expect(few.current.hits.map(({ item }) => item.name)).toEqual(["Town 0", "Town 1", "Town 2"]);
  });

  it("puts a slip after every true hit", () => {
    const items: readonly Town[] = [
      { name: "Lisbon" },
      { name: "Lisboa" },
      { name: "Lisben" },
      { name: "Lisbon" },
    ];
    const { result, rerender } = watch({ items });
    rerender({ query: "lisben", items, text: byName });
    // The exact one first, then the slips in their order, without marks.
    expect(names(result.current.hits)).toEqual(["Lisben", "Lisbon", "Lisbon"]);
    expect(result.current.hits.map(({ marks }) => marks)).toEqual([[[0, 6]], [], []]);
  });

  it("asks text once for each item while the items stay the same", () => {
    const text = vi.fn(byName);
    const { rerender } = renderHook(
      ({ query }: { query: string }) => useSearchList(towns, { text, search: query }),
      { initialProps: { query: "l" } },
    );
    expect(text).toHaveBeenCalledTimes(towns.length);
    for (const query of ["li", "lis", ""]) {
      rerender({ query });
    }
    expect(text).toHaveBeenCalledTimes(towns.length);
  });

  it("looks in the other texts too, and marks only the first", () => {
    const items: readonly Town[] = [{ name: "Lisbon" }, { name: "Olisipo", alias: "Lisbon" }];
    const text = (town: Town) => [town.name, town.alias ?? ""];
    const { result, rerender } = watch({ items, text });
    rerender({ query: "lisbon", items, text });
    expect(names(result.current.hits)).toEqual(["Lisbon", "Olisipo"]);
    // Marks for the alias would stand on the wrong letters of the name.
    expect(result.current.hits.map(({ marks }) => marks)).toEqual([[[0, 6]], []]);
  });

  it("forgives a slip in the beginning of a word, and two letters in the wrong order", () => {
    const items: readonly Town[] = [{ name: "Bristol Airport" }];
    const { result, rerender } = watch({ items });
    for (const query of ["airbo", "brsitol", "bristol aiport", "airprt bristl"]) {
      rerender({ query, items, text: byName });
      expect(names(result.current.hits), query).toEqual(["Bristol Airport"]);
    }
    rerender({ query: "airboat", items, text: byName });
    expect(result.current.hits).toEqual([]);
  });

  it.each([
    ["one letter more", "lissbon", true],
    ["one letter less", "libon", true],
    ["another letter", "lixbon", true],
    ["two that changed places", "libson", true],
    ["two others", "lixxon", false],
    ["one that moved and another", "libxon", false],
    ["another and one that moved", "lixson", false],
    ["two that changed places and another", "libsxn", false],
    ["two more", "lisssbon", false],
    ["only signs", "?!", false],
  ])("counts %s as a slip or not", (_, query, isHit) => {
    const items: readonly Town[] = [{ name: "Lisbon" }];
    const { result, rerender } = watch({ items });
    rerender({ query, items, text: byName });
    expect(names(result.current.hits)).toEqual(isHit ? ["Lisbon"] : []);
  });

  it("takes a number as it is, for another one is no slip", () => {
    const items: readonly Town[] = [
      { name: "Invoice 1042" },
      { name: "Invoice 1043" },
      { name: "Invoice 10421" },
    ];
    const { result, rerender } = watch({ items });
    rerender({ query: "1042", items, text: byName });
    expect(names(result.current.hits)).toEqual(["Invoice 1042", "Invoice 10421"]);
    rerender({ query: "invocie 1043", items, text: byName });
    expect(names(result.current.hits)).toEqual(["Invoice 1043"]);
  });

  it("looks in a new list, and in its new texts", () => {
    const { result, rerender } = watch({ items: [{ name: "Lisbon" }] });
    rerender({ query: "porto", items: [{ name: "Lisbon" }], text: byName });
    expect(result.current.hits).toEqual([]);
    rerender({ query: "porto", items: [{ name: "Porto" }], text: byName });
    expect(names(result.current.hits)).toEqual(["Porto"]);
  });

  it("is controlled when the owner holds the search", () => {
    const onSearchChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ search }: { search: string }) =>
        useSearchList(towns, { text: byName, search, onSearchChange }),
      { initialProps: { search: "" } },
    );
    expect(result.current.search).toBe("");
    act(() => result.current.setSearch("lis"));
    expect(onSearchChange).toHaveBeenCalledWith("lis");
    // The owner has not answered, so nothing changes until it does.
    expect(result.current.search).toBe("");
    rerender({ search: "lis" });
    expect(result.current.search).toBe("lis");
    expect(names(result.current.hits)).toEqual(["Lisbon", "Lisboa", "Lisben"]);
  });

  it("keeps the same functions and works in StrictMode", () => {
    const { result, rerender } = renderHook(() => useSearchList(towns, { text: byName }), {
      wrapper: StrictMode,
    });
    const first = result.current.setSearch;
    rerender();
    expect(result.current.setSearch).toBe(first);
    act(() => first("lis"));
    expect(names(result.current.hits)).toEqual(["Lisbon", "Lisboa", "Lisben"]);
  });

  it("gives the first answer on a server", () => {
    expect(renderToString(<Probe />)).toBe("<p>3</p>");
  });
});
