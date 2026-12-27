// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PageIntroPlain } from "./page-intro-plain";
import * as data from "./page-intro-plain-data";

afterEach(cleanup);

testSectionContract(PageIntroPlain, {
  level: 1,
  looks: [
    { look: "plain" },
    { look: "pattern" },
    { look: "picture" },
    { align: "center" },
    { date: "2026-03-14" },
  ],
  optional: { trail: null, description: null, action: null },
  data,
});

it("writes the day for people and for machines", () => {
  const { container } = render(<PageIntroPlain date="2026-03-14" />);
  const time = container.querySelector("time");
  expect(time?.dateTime).toBe("2026-03-14");
  expect(time?.parentElement?.textContent).toBe("Last changed March 14, 2026");
});

it("leads back to the nearest page that has an address", () => {
  const trail = [{ label: "Home", href: "/" }, { label: "Who it's for" }, { label: "Museums" }];
  render(<PageIntroPlain trail={trail} />);
  expect(screen.getByRole("link", { name: "Back to Home" }).getAttribute("href")).toBe("/");
});
