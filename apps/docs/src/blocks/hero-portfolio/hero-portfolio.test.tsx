// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { beforeAll, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { HeroPortfolio } from "./hero-portfolio";
import * as data from "./hero-portfolio-data";

// Until the script is there the clock holds the place of a time, that of 1970: the same moment, the same words.
beforeAll(() => {
  vi.useFakeTimers({ now: 0, toFake: ["Date"] });
  return () => vi.useRealTimers();
});

testSectionContract(HeroPortfolio, {
  level: 1,
  looks: [{ availability: { text: "Booked until June", isFree: false } }],
  optional: {
    description: null,
    portrait: null,
    availability: null,
    place: null,
    action: null,
    email: null,
    pieces: [],
  },
  data,
  later: [data.labels.copied, data.labels.notCopied, data.place?.timeZone ?? ""],
});

it("takes pieces whose pages aren't there yet, all with the same address", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<HeroPortfolio pieces={data.pieces.map((piece) => ({ ...piece, href: "#" }))} />);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
  cleanup();
});
