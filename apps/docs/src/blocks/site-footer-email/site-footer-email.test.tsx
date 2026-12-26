// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { beforeAll, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterEmail } from "./site-footer-email";
import * as data from "./site-footer-email-data";

// Until the script is there the clock holds the place of a time, that of 1970: the same moment, the same words.
beforeAll(() => {
  vi.useFakeTimers({ now: 0, toFake: ["Date"] });
  return () => vi.useRealTimers();
});

testSectionContract(SiteFooterEmail, {
  landmark: "contentinfo",
  looks: [{ tone: "inverse" }],
  optional: { title: null, availability: null, place: null, facts: [], legal: [] },
  data,
  later: [data.labels.copied, data.labels.notCopied, data.place?.timeZone ?? ""],
});

it("takes links whose pages aren't there yet, all with the same address", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<SiteFooterEmail legal={data.legal.map((link) => ({ ...link, href: "#" }))} />);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
  cleanup();
});
