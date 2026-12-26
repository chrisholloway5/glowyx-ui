// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { QuestionsAccordion } from "./questions-accordion";
import * as data from "./questions-accordion-data";

afterEach(cleanup);

testSectionContract(QuestionsAccordion, {
  looks: [{ look: "cards" }, { defaultOpen: ["try", "last-year"] }],
  optional: { description: null, help: null },
  data,
  addresses: data.questions.map(({ id }) => id),
});

it("has every answer in the server's HTML, open or not", () => {
  const html = document.createElement("div");
  html.innerHTML = renderToString(<QuestionsAccordion />);
  const answers = [...html.querySelectorAll("[data-slot=question-answer]")];
  expect(answers).toHaveLength(data.questions.length);
  for (const answer of answers) expect(answer.textContent).not.toBe("");
});

it("opens those it is told to, and no other", () => {
  render(<QuestionsAccordion defaultOpen={["leave", "who-sees"]} />);
  const open = screen.getAllByRole("button", { expanded: true }).map((one) => one.textContent);
  expect(open).toEqual(["How do we leave?", "Who can see our plans?"]);
});
