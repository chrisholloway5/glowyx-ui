// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TestimonialSingle } from "./testimonial-single";
import * as data from "./testimonial-single-data";

afterEach(cleanup);

testSectionContract(TestimonialSingle, {
  level: 0,
  looks: [{ look: "portrait" }],
  optional: { logo: null, story: null },
  data,
});

const sizeOf = (text: string) => {
  cleanup();
  render(<TestimonialSingle quote={{ ...data.quote, highlight: undefined, text }} />);
  return document.querySelector("blockquote")?.className.match(/@5xl:text-\S+/)?.[0];
};

it("writes a long quote smaller, and a wide script as if it were long", () => {
  const words = (count: number) => Array.from({ length: count }, () => "words").join(" ");
  const sizes = [8, 40, 60].map((count) => sizeOf(words(count)));
  expect(new Set(sizes).size).toBe(3);
  expect(sizeOf("会".repeat(100))).toBe(sizes[1]);
});
