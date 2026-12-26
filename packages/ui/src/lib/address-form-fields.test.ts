import { describe, expect, it } from "vitest";
import {
  type AddressMemory,
  addressFormCells,
  addressFormFormat,
  isSameAddress,
  moveAddress,
  regionIn,
} from "./address-form-fields.js";
import type { Address } from "./address-formats.js";

const cellsOf = (country: string, locale = "en", hidden: readonly string[] = []) =>
  addressFormCells(
    addressFormFormat(country, locale),
    (field) => !["line2", "line3", ...hidden].includes(field),
  ).map(({ field, span }) => `${field} ${span}`);

/** From one country to the next, as the form does it. */
function move(address: Address, country: string, memory: AddressMemory | null = null) {
  return moveAddress(address, country, {
    from: addressFormFormat(address.country, "en"),
    to: addressFormFormat(country, "en"),
    fromCountry: address.country,
    memory,
  });
}

describe("the fields of a form", () => {
  it("are those of the country, line by line", () => {
    expect(cellsOf("DE")).toEqual(["company 6", "name 6", "line1 6", "postalCode 2", "city 4"]);
    expect(cellsOf("US")).toEqual([
      "name 6",
      "company 6",
      "line1 6",
      "city 2",
      "region 2",
      "postalCode 2",
    ]);
    expect(cellsOf("HK")).toEqual(["name 6", "company 6", "line1 6", "district 6", "city 6"]);
  });

  it("share out a line anew when one of them is hidden", () => {
    expect(cellsOf("US", "en", ["region"]).slice(-2)).toEqual(["city 4", "postalCode 2"]);
    expect(cellsOf("US", "en", ["postalCode"]).slice(-2)).toEqual(["city 3", "region 3"]);
  });

  it("go from the large to the small only in the country's own language", () => {
    expect(cellsOf("JP", "ja-JP")[0]).toBe("postalCode 6");
    expect(cellsOf("JP", "en-JP")[0]).toBe("name 6");
    expect(cellsOf("JP", "zh")[0]).toBe("name 6");
    expect(cellsOf("DE", "ja")[0]).toBe("company 6");
  });
});

describe("regionIn", () => {
  const states = addressFormFormat("US", "en");

  it("finds a region by its code, its name and its name in the country's writing", () => {
    expect(regionIn(states, "ca")?.code).toBe("CA");
    expect(regionIn(states, " California ")?.code).toBe("CA");
    expect(regionIn(addressFormFormat("JP", "en"), "東京都")?.name).toBe("Tokyo");
    expect(regionIn(addressFormFormat("ES", "en"), "Cadiz")?.code).toBe("CA");
  });

  it("finds nothing for another text, and nothing without a list", () => {
    expect(regionIn(states, "Kent")).toBeUndefined();
    expect(regionIn(states, "")).toBeUndefined();
    expect(regionIn(addressFormFormat("GB", "en"), "CA")).toBeUndefined();
  });
});

describe("moveAddress", () => {
  const berlin: Address = {
    name: "Ana Reyes",
    line1: "Hauptstr. 5",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };

  it("keeps what both countries ask for", () => {
    expect(move(berlin, "FR").address).toEqual({ ...berlin, country: "FR" });
  });

  it("leaves out what a country has no use for, and brings it back", () => {
    const away = move(berlin, "HK");
    expect(away.address).not.toHaveProperty("postalCode");
    expect(move(away.address, "DE", away.memory).address).toEqual(berlin);
  });

  it("forgets it for another address", () => {
    const away = move(berlin, "HK");
    const other = { ...away.address, name: "Somebody else" };
    expect(move(other, "DE", away.memory).address).not.toHaveProperty("postalCode");
  });

  it("doesn't put an old text over a new one", () => {
    const away = move(berlin, "HK");
    const back = { ...away.address, postalCode: "99999" };
    const memory = { ...away.memory, of: back };
    expect(move(back, "DE", memory).address.postalCode).toBe("99999");
  });

  it("never takes the code of one list for that of another", () => {
    const west = { ...berlin, region: "CA", country: "US" };
    expect(move(west, "IT").address).not.toHaveProperty("region");
    const back = move(west, "IT");
    expect(move(back.address, "US", back.memory).address.region).toBe("CA");
  });

  it("finds a typed region in the list of the next country", () => {
    const typed = { ...berlin, region: "Ontario", country: "" };
    expect(move(typed, "CA").address.region).toBe("ON");
    expect(move(typed, "US").address).not.toHaveProperty("region");
    // Without a list nobody can say that it is wrong.
    expect(move(typed, "MY").address.region).toBe("Ontario");
  });

  it("leaves alone what the form doesn't ask for", () => {
    const { address } = moveAddress({ ...berlin, region: "BE" }, "HK", {
      from: addressFormFormat("DE", "en"),
      to: addressFormFormat("HK", "en"),
      fromCountry: "DE",
      memory: null,
      hidden: ["region", "postalCode"],
    });
    expect(address).toMatchObject({ region: "BE", postalCode: "10115", country: "HK" });
  });
});

describe("isSameAddress", () => {
  it("takes an empty part for one that is missing", () => {
    expect(isSameAddress({ country: "DE" }, { country: "DE", city: "" })).toBe(true);
    expect(isSameAddress({ country: "DE" }, { country: "DE", city: "Bonn" })).toBe(false);
    expect(isSameAddress({ country: "DE" }, { country: "AT" })).toBe(false);
  });
});
