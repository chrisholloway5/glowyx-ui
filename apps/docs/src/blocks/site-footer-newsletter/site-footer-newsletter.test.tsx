// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterNewsletter } from "./site-footer-newsletter";
import * as data from "./site-footer-newsletter-data";

afterEach(cleanup);

const { empty, invalid, failed, wrong, edit } = data.labels;

testSectionContract(SiteFooterNewsletter, {
  landmark: "contentinfo",
  optional: {
    description: null,
    privacyHref: null,
    last: null,
    brand: null,
    groups: [],
    rights: null,
    legal: [],
  },
  data,
  later: [empty, invalid, failed, wrong, edit],
});

const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Your email address" });
const send = () => fireEvent.click(screen.getByRole("button", { name: "Send it to me" }));

it("has a field that a phone can fill in, and no box that is ticked beforehand", () => {
  render(<SiteFooterNewsletter />);
  expect(field().type).toBe("email");
  expect(field().autocomplete).toBe("email");
  expect(screen.queryByRole("checkbox")).toBeNull();
});

it("says what is wrong with an address, and keeps it", async () => {
  render(<SiteFooterNewsletter />);
  send();
  expect(await screen.findByText(empty)).toBeDefined();
  fireEvent.change(field(), { target: { value: "ines@" } });
  send();
  expect(await screen.findByText(invalid)).toBeDefined();
  expect(field().value).toBe("ines@");
});

it("says where the email went, and lets people change the address", async () => {
  render(<SiteFooterNewsletter />);
  fireEvent.change(field(), { target: { value: "ines@kelpworth.example" } });
  send();
  const answer = await screen.findByText(/Look into your email/, undefined, { timeout: 4000 });
  expect(answer.textContent).toContain("ines@kelpworth.example");
  fireEvent.click(screen.getByRole("button", { name: edit }));
  expect(field().value).toBe("ines@kelpworth.example");
});

it("has its headings on one level, the letter first", () => {
  render(<SiteFooterNewsletter headingLevel={3} />);
  const names = within(screen.getByRole("contentinfo"))
    .getAllByRole("heading", { level: 3 })
    .map((one) => one.textContent);
  expect(names).toEqual([data.text.title, ...data.groups.map(({ heading }) => heading)]);
});
