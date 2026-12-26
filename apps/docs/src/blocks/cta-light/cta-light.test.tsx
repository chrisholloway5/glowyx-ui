// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Aurora } from "glowyx-ui";
import { afterEach, beforeAll, expect, it } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { CtaLight } from "./cta-light";
import * as data from "./cta-light-data";

beforeAll(installObserverMocks);
afterEach(cleanup);

testSectionContract(CtaLight, {
  looks: [{ light: null }],
  optional: { eyebrow: null },
  data,
  later: [data.labels.start],
});

it("stops its light by a button that comes before the call", async () => {
  const { container } = render(<CtaLight light={<Aurora />} />);
  const light = container.querySelector("[data-glowyx-aurora]");
  const button = screen.getByRole("button", { name: data.labels.stop });
  const call = screen.getByRole("link", { name: data.action.label });
  expect(button.compareDocumentPosition(call)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  await userEvent.click(button);
  expect(light?.hasAttribute("data-paused")).toBe(true);
  expect(screen.getByRole("button", { name: data.labels.start })).toBeDefined();
});

it("has no button where nothing moves", () => {
  render(<CtaLight light={null} />);
  expect(screen.queryByRole("button")).toBeNull();
});

it("is dark inside its panel alone", () => {
  const { container } = render(<CtaLight />);
  const dark = container.querySelectorAll(".dark");
  expect(dark).toHaveLength(1);
  expect(dark[0]?.getAttribute("data-slot")).toBe("section-panel");
});
