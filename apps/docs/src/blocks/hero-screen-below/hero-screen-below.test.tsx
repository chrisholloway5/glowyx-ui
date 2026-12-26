// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { HeroScreenBelow } from "./hero-screen-below";
import * as data from "./hero-screen-below-data";

afterEach(cleanup);

testSectionContract(HeroScreenBelow, {
  level: 1,
  looks: [{ look: "rising" }, { address: null }],
  optional: { eyebrow: null, description: null, secondAction: null, note: null, captions: null },
  data,
});

it("is one image with a sentence, whatever is on the screen", () => {
  // biome-ignore lint/performance/noImgElement: what somebody puts there who has no Next.js
  const picture = <img src="/week.webp" alt="" width={2240} height={1400} />;
  render(<HeroScreenBelow screen={picture} screenLabel="A week with its jobs" />);
  expect(screen.getByRole("img", { name: "A week with its jobs" })).toBeTruthy();
  expect(screen.getAllByRole("img")).toHaveLength(1);
});
