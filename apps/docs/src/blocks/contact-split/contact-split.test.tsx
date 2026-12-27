// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ContactSplit } from "./contact-split";
import * as data from "./contact-split-data";

afterEach(cleanup);

const { text, place } = data;

testSectionContract(ContactSplit, {
  looks: [{ look: "inverse" }],
  optional: { description: null, reply: null, privacy: null, hours: null, topics: [] },
  data,
});

it("says when you answer in the same words at every place", () => {
  const { container } = render(<ContactSplit reply="We answer by Friday." />);
  const said = [...container.querySelectorAll("p")].filter(({ textContent }) =>
    textContent?.includes("We answer by Friday."),
  );
  expect(said).toHaveLength(2);
  expect(container.textContent).not.toContain(text.reply);
});

it("has the facts before the form, and names the form", () => {
  render(<ContactSplit />);
  const form = screen.getByRole("form", { name: text.formTitle });
  const [number] = screen.getAllByRole("link", { name: `Call ${place.phone}` });
  expect(number?.getAttribute("href")).toBe("tel:+12125550142");
  expect(
    (number as Element).compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("leaves no trace of a fact that isn't known", () => {
  const { name, kind, url } = place;
  render(<ContactSplit place={{ name, kind, url }} hours={null} />);
  expect(screen.queryAllByRole("link")).toEqual([]);
  expect(screen.queryAllByRole("term")).toEqual([]);
});

it("counts a single character as people say it", () => {
  const { left } = data.labels;
  expect([left(12), left(1), left(-1), left(-3)]).toEqual([
    "12 characters left",
    "1 character left",
    "1 character too many",
    "3 characters too many",
  ]);
});

it("has an address in place of the form where no script runs", () => {
  render(<ContactSplit />);
  const form = screen.getByRole("form", { name: text.formTitle });
  expect(form.closest('[class~="noscript:hidden"]')).not.toBeNull();
  const instead = screen.getByText(data.labels.noScript, { exact: false });
  expect(instead.className).toMatch(/(^| )hidden .*noscript:block/);
  expect(instead.querySelector("a")?.getAttribute("href")).toBe(`mailto:${place.email}`);
});

it("takes a form of your own", () => {
  render(<ContactSplit form={<form aria-label="Mine" />} />);
  expect(screen.getAllByRole("form")).toHaveLength(1);
  expect(within(screen.getByRole("form", { name: "Mine" })).queryByRole("textbox")).toBeNull();
});
