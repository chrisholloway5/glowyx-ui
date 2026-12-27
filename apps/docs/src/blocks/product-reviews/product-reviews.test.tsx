// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ProductReviews } from "./product-reviews";
import * as data from "./product-reviews-data";
import { everything, findReviews, valuesOf } from "./product-reviews-filter";

afterEach(cleanup);

const [first] = data.reviews;
/** The one that says how many there are. The others belong to buttons that load. */
const counted = () => screen.queryAllByRole("status").find((one) => one.tagName === "P");
const status = () => counted()?.textContent;
const articles = () => screen.queryAllByRole("article");

testSectionContract(ProductReviews, {
  looks: [{ look: "band" }],
  optional: { source: "", removed: 0, fit: null, topics: [], sameAs: null, write: null },
  data,
  // Each review can be linked to by its id.
  addresses: data.reviews.map(({ id }) => id),
  later: [
    // Those that come with a press, the words of a photo, and what topics look for.
    ...textsIn(data.reviews),
    ...textsIn(data.topics.map(({ words }) => words)),
    ...textsIn([data.fit?.low, data.fit?.high, data.fit?.middle]),
    data.labels.noneYet,
    data.labels.noneFound,
    data.labels.showAll,
  ],
});

it("begins with what helped most, and not with the best", () => {
  render(<ProductReviews step={7} />);
  const names = articles().map((one) => within(one).queryByRole("heading")?.textContent);
  expect(names[0]).toBe("Dry after an hour in the hills");
  expect(names[1]).toBe("A button came off in the first week");
});

it("narrows by a row of stars, says how many are left, and takes that back with a second press", async () => {
  const user = userEvent.setup();
  render(<ProductReviews step={9} />);
  expect(status()).toBe("7 reviews");
  const one = screen.getByRole("button", { name: /^1 star,/ });
  await user.click(one);
  expect(one.getAttribute("aria-pressed")).toBe("true");
  expect(status()).toBe("2 reviews");
  expect(articles()).toHaveLength(2);
  await user.click(one);
  expect(status()).toBe("7 reviews");
});

it("counts for each topic what a press on it leaves, also once stars and a size are set", async () => {
  const user = userEvent.setup();
  render(<ProductReviews />);
  const compare = async () => {
    const chips = screen.getAllByRole("checkbox");
    expect(chips).toHaveLength(data.topics.length);
    for (const chip of chips) {
      const said = Number(chip.querySelector("[data-slot=choice-chip-count]")?.textContent);
      await user.click(chip);
      expect([chip.textContent, status()]).toEqual([chip.textContent, data.labels.shown(said)]);
      await user.click(chip);
    }
  };
  await compare();
  await user.click(screen.getByRole("button", { name: /^5 stars,/ }));
  await compare();
  await user.click(screen.getByRole("combobox", { name: "Size bought" }));
  await user.click(screen.getByRole("option", { name: "Size bought: M" }));
  await compare();
});

it("leads out of a choice that nobody wrote about", async () => {
  const user = userEvent.setup();
  render(<ProductReviews />);
  await user.click(screen.getByRole("button", { name: /^1 star,/ }));
  await user.click(screen.getByRole("checkbox", { name: /^Sleeves/ }));
  expect(screen.getByText(data.labels.noneFound)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: data.labels.showAll }));
  expect(status()).toBe("7 reviews");
  expect(document.activeElement).toBe(counted());
});

it("draws no spread of three ratings, and still says where they are from", () => {
  render(
    <ProductReviews
      distribution={{ 5: 2, 4: 0, 3: 0, 2: 1, 1: 0 }}
      reviews={data.reviews.slice(0, 2)}
    />,
  );
  expect(screen.queryByRole("button", { name: /stars?,/ })).toBeNull();
  expect(screen.getByText(data.text.source, { exact: false })).toBeTruthy();
});

it("asks for the first one where nobody has written", () => {
  render(<ProductReviews distribution={{ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }} reviews={[]} />);
  expect(screen.getByText(data.labels.noneYet)).toBeTruthy();
  expect(screen.getByRole("link", { name: data.write?.label })).toBeTruthy();
  expect(counted()).toBeUndefined();
});

it("asks for a vote only where somebody takes it", async () => {
  const user = userEvent.setup();
  const onVote = vi.fn(async () => {});
  const { rerender } = render(
    <ProductReviews reviews={[first as (typeof data.reviews)[number]]} />,
  );
  expect(screen.queryByRole("button", { name: /^Helpful/ })).toBeNull();
  expect(screen.getByText("31 people found this helpful")).toBeTruthy();
  rerender(<ProductReviews reviews={[first as (typeof data.reviews)[number]]} onVote={onVote} />);
  await user.click(screen.getByRole("button", { name: /^Helpful/ }));
  expect(onVote).toHaveBeenCalledWith("review-1", true);
});

it("finds a topic in every language that it has words for, and a size", () => {
  const by = { topics: data.topics, sameAs: "Size bought" };
  const ids = (choice: object) =>
    findReviews(data.reviews, { ...everything, ...choice }, by, "newest").map(({ id }) => id);
  expect(ids({ topic: "Rain" })).toEqual(["review-1", "review-3"]);
  expect(ids({ same: "M" })).toEqual(["review-1", "review-4"]);
  expect(ids({ topic: "Rain", same: "M" })).toEqual(["review-1"]);
});

it("lists sizes from the smallest on, and numbers by what they are worth", () => {
  const listed = (values: string[]) =>
    valuesOf(
      values.map((value, at) => ({
        ...(first as (typeof data.reviews)[number]),
        id: `${at}`,
        facts: [{ label: "Size", value }],
      })),
      "Size",
      "en",
    );
  expect(listed(["M", "XXL", "XS", "L", "M", "S", "XL"])).toEqual([
    ...["XS", "S", "M", "L", "XL", "XXL"],
  ]);
  expect(listed(["3XL", "xs", "One size", "L"])).toEqual(["xs", "L", "3XL", "One size"]);
  expect(listed(["10", "39", "9", "39.5"])).toEqual(["9", "10", "39", "39.5"]);
  expect(listed(["100 ml", "50 ml"])).toEqual(["50 ml", "100 ml"]);
});
