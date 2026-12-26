// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ProductDetails } from "./product-details";
import * as data from "./product-details-data";

afterEach(cleanup);

const measures = data.groups.slice(0, 1);
const factOf = (term: string) =>
  screen.getByText(term, { selector: "dt, dt *" }).closest("dl > div")?.querySelector("dd")
    ?.textContent;

testSectionContract(ProductDetails, {
  looks: [{ look: "sheet" }, { look: "folded" }],
  optional: { story: [], picture: null, highlights: [], groups: [], care: [], downloads: [] },
  data,
  // What is only for size L, and in the other system.
  later: textsIn(
    data.groups.flatMap(({ facts }) => facts.map(({ value, when }) => [value, when])),
  ).filter((text) => / (in|lb|oz)\b|^107|^65|^830/.test(text)),
});

it("shows the facts of what is chosen, and says of which kind they are", () => {
  const { rerender } = render(<ProductDetails groups={measures} />);
  expect(factOf("Length")).toBe("104 cm");
  rerender(<ProductDetails groups={measures} chosen={{ Size: "L", Colour: "moss" }} />);
  expect(factOf("Length")).toBe("107 cm for L");
  expect(factOf("Folded")).toBe("26 by 18 cm");
  expect(screen.getAllByText("Length")).toHaveLength(1);
});

it("leaves out a fact that is only for another kind", () => {
  render(
    <ProductDetails
      groups={[
        { title: "Hood", facts: [{ label: "Hood", value: "With a cord", when: { Size: "XL" } }] },
      ]}
      chosen={{ Size: "M" }}
    />,
  );
  // Its group has no heading either.
  expect(screen.queryByText("Hood")).toBeNull();
});

it("switches all measures at once, and has no switch where nothing is measured", async () => {
  const user = userEvent.setup();
  render(<ProductDetails />);
  await user.click(screen.getByRole("radio", { name: data.labels.imperial }));
  expect(factOf("Length")).toBe("41 in");
  expect(factOf("Weight")).toBe("1 lb 12 oz");
  cleanup();
  render(<ProductDetails groups={data.groups.slice(1)} />);
  expect(screen.queryByRole("radiogroup")).toBeNull();
});

it("begins with the measures it is told", () => {
  render(<ProductDetails units="imperial" />);
  expect(factOf("Length")).toBe("41 in");
});

it("names a file with its size, and links it", () => {
  render(<ProductDetails />);
  const link = screen.getByRole("link", { name: "Coating it again.pdf 1.2 MB" });
  expect(link.getAttribute("href")).toBe("/files/coating-it-again.pdf");
});

it("says on a folded part what is in it", () => {
  render(<ProductDetails look="folded" headingLevel={3} />);
  const [first, second] = screen.getAllByRole("heading", { level: 4 });
  expect(
    within(first as HTMLElement)
      .getByRole("button")
      .getAttribute("aria-expanded"),
  ).toBe("true");
  const button = within(second as HTMLElement).getByRole("button");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(button.textContent).toContain("Outside: Cotton with a coating free of wax");
});
