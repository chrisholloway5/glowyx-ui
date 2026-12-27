// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { CtaCentered } from "./cta-centered";
import * as data from "./cta-centered-data";

afterEach(cleanup);

testSectionContract(CtaCentered, {
  looks: [{ look: "muted" }, { look: "inverse" }, { look: "open" }],
  optional: { description: null, secondAction: null, note: null },
  data,
});

it("takes a form in place of the buttons", () => {
  render(
    <CtaCentered>
      <form aria-label="Try it" />
    </CtaCentered>,
  );
  expect(screen.getByRole("form", { name: "Try it" })).toBeTruthy();
  expect(screen.queryAllByRole("link")).toEqual([]);
  // What takes the worry away still stands below it.
  expect(screen.getByText(data.text.note)).toBeTruthy();
});
