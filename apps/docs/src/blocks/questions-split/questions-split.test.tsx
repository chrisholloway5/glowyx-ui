// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { QuestionsSplit } from "./questions-split";
import * as data from "./questions-split-data";

afterEach(cleanup);

testSectionContract(QuestionsSplit, {
  looks: [{ defaultOpen: ["price"] }, { tone: "muted" }],
  optional: { description: null, colleague: null },
  addresses: data.questions.map(({ id }) => id),
  data,
});

it("opens several answers at once, and has the person after all of them", () => {
  render(<QuestionsSplit />);
  const buttons = screen.getAllByRole("button");
  expect(buttons).toHaveLength(data.questions.length);
  for (const button of buttons.slice(0, 2)) fireEvent.click(button);
  expect(buttons.filter((one) => one.getAttribute("aria-expanded") === "true")).toHaveLength(2);
  const person = screen.getByRole("link", { name: "Write to Marta" });
  const last = buttons.at(-1) as HTMLElement;
  expect(last.compareDocumentPosition(person) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it("draws a person without a picture, a text or hours", () => {
  const action = { label: "Write to us", href: "/write" };
  render(<QuestionsSplit colleague={{ title: "Ask us", action }} />);
  const card = screen.getByRole("heading", { name: "Ask us" }).parentElement;
  expect(card?.querySelectorAll("p, div")).toHaveLength(0);
  expect(document.querySelector("svg.size-full, [class*=size-20]")).toBeNull();
});
