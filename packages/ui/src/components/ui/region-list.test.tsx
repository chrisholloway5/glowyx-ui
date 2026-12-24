import { act, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CountryCode } from "../../lib/region-data.js";
import { Combobox, ComboboxContent, ComboboxInput } from "./combobox.js";
import { RegionList, type UseRegionListOptions, useRegionList } from "./region-list.js";

const codes: readonly CountryCode[] = ["SE", "DE", "AT", "GB"];

function List(props: Partial<UseRegionListOptions<CountryCode>>) {
  const { nameOf, root } = useRegionList({ kind: "country", codes, locale: "en", ...props });
  return (
    <Combobox {...root} defaultOpen itemToStringLabel={nameOf}>
      <ComboboxInput aria-label="Country" />
      <ComboboxContent>
        <RegionList nameOf={nameOf} suggestedLabel="Suggested" emptyLabel="None" />
      </ComboboxContent>
    </Combobox>
  );
}

const useCountries = (options: Partial<UseRegionListOptions<CountryCode>>) =>
  useRegionList({ kind: "country", codes, locale: "en", ...options });

describe("useRegionList", () => {
  it("sorts by name, leaves out and takes other names", () => {
    const { result } = renderHook(() =>
      useCountries({ exclude: ["AT"], names: { GB: "Britain" } }),
    );
    expect(result.current.sorted).toEqual(["GB", "DE", "SE"]);
    expect(result.current.nameOf("GB")).toBe("Britain");
  });

  it("puts only those on top that are in the list, each once", () => {
    const { result } = renderHook(() => useCountries({ first: ["SE", "FR", "SE"] }));
    expect(result.current.first).toEqual(["SE"]);
  });

  it("keeps its list while the arrays are written anew in each render", () => {
    const { result, rerender } = renderHook(() => useCountries({ first: ["SE"], exclude: ["AT"] }));
    const { sorted } = result.current;
    rerender();
    expect(result.current.sorted).toBe(sorted);
  });
});

describe("RegionList", () => {
  it("names the group on top and shows its countries below again", async () => {
    render(<List first={["GB"]} />);
    await act(async () => {});
    expect(screen.getByRole("group", { name: "Suggested" }).textContent).toContain(
      "United Kingdom",
    );
    const names = screen.getAllByRole("option").map((option) => option.textContent?.slice(2));
    expect(names).toEqual(["United Kingdom", "Austria", "Germany", "Sweden", "United Kingdom"]);
    // The code is there for the eyes alone.
    expect(screen.getByRole("option", { name: "Austria" })).toBeTruthy();
  });

  it("says so when it is empty", async () => {
    render(<List codes={[]} />);
    await act(async () => {});
    expect(screen.getByText(/None/)).toBeTruthy();
  });
});
