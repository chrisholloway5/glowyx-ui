// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { CtaBar } from "./cta-bar";
import * as data from "./cta-bar-data";

afterEach(cleanup);

testSectionContract(CtaBar, {
  looks: [{ look: "band" }, { look: "card" }],
  optional: { description: null, secondAction: null },
  data,
});

it("takes a form in place of the buttons", () => {
  render(
    <CtaBar>
      <form aria-label="Send it to me" />
    </CtaBar>,
  );
  expect(screen.getByRole("form", { name: "Send it to me" })).toBeTruthy();
  expect(screen.queryAllByRole("link")).toEqual([]);
});
