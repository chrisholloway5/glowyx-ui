// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PricingTable } from "./pricing-table";
import * as data from "./pricing-table-data";

afterEach(cleanup);

testSectionContract(PricingTable, { optional: { description: null, note: null }, data });

const texts = (elements: readonly Element[]) => elements.map((element) => element.textContent);

it("says in words what a check and a dash mean, and that a plan left out hasn't got it", () => {
  const lines = [{ name: "Shifts", values: { room: false, house: true } }];
  render(<PricingTable groups={[{ name: "People", lines }]} />);
  const cells = within(screen.getByRole("row", { name: /^Shifts/ })).getAllByRole("cell");
  expect(texts(cells)).toEqual(["Not included", "Included", "Not included"]);
});

it("shows only what differs when asked, and no group without a line", async () => {
  const same = { name: "Board", values: { room: true, house: true, town: true } };
  const other = { name: "Houses", values: { room: "1", house: "1", town: "12" } };
  render(
    <PricingTable
      groups={[
        { name: "Alike", lines: [same] },
        { name: "Mixed", lines: [{ ...same, name: "Lists" }, other] },
      ]}
    />,
  );
  const heads = () => texts(screen.getAllByRole("rowheader"));
  expect(heads()).toEqual(["Alike", "Board", "Mixed", "Lists", "Houses"]);
  await userEvent.click(screen.getByRole("switch", { name: "Only what differs" }));
  expect(heads()).toEqual(["Mixed", "Houses"]);
});

it("explains a line in a small window beside its name", async () => {
  render(<PricingTable />);
  await userEvent.click(screen.getByRole("button", { name: "About shifts and swaps" }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain("Everybody sees their shifts on the phone");
});
