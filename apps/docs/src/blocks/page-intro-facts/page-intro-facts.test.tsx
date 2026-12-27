// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PageIntroFacts } from "./page-intro-facts";
import * as data from "./page-intro-facts-data";

afterEach(cleanup);

testSectionContract(PageIntroFacts, {
  level: 1,
  looks: [{ tone: "muted" }],
  optional: { trail: null, description: null, action: null, facts: [], picture: null },
  data,
});

it("leaves out a fact without a value, and no list where none has one", () => {
  const { container, rerender } = render(
    <PageIntroFacts
      facts={[
        { term: "Client", value: "" },
        { term: "Year", value: 0 },
        { term: "People", value: [null, "Ida", ""] },
        { term: "Place", value: undefined },
      ]}
    />,
  );
  const words = (selector: string) =>
    [...container.querySelectorAll(selector)].map((el) => el.textContent);
  expect(words("dt")).toEqual(["Year", "People"]);
  expect(words("dd")).toEqual(["0", "Ida"]);
  rerender(<PageIntroFacts facts={[{ term: "Client", value: null }]} />);
  expect(container.querySelector("dl")).toBeNull();
});

it("leads back to the nearest page that has an address", () => {
  render(<PageIntroFacts />);
  expect(screen.getByRole("link", { name: "Back to Work" }).getAttribute("href")).toBe("#work");
});
