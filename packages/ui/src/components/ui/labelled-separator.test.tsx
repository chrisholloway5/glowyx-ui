import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SeparatorLabel } from "./labelled-separator.js";
import { Separator } from "./separator.js";

it("puts its words into the accessibility tree", () => {
  render(
    <Separator>
      <SeparatorLabel>or</SeparatorLabel>
    </Separator>,
  );
  const label = screen.getByText("or");
  expect(label.tagName).toBe("SPAN");
  expect(label).toHaveAttribute("data-slot", "separator-label");
  expect(label.closest("[aria-hidden=true], [role=separator]")).toBeNull();
});

it("can be a heading", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Separator>
      <SeparatorLabel ref={ref} render={<h3 />} className="text-foreground">
        3 new messages
      </SeparatorLabel>
    </Separator>,
  );
  const heading = screen.getByRole("heading", { level: 3, name: "3 new messages" });
  expect(ref.current).toBe(heading);
  expect(heading).toHaveClass("text-foreground");
});

it("can be a button, with its name and the keyboard", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(
    <Separator>
      <SeparatorLabel render={<button type="button" />} onClick={onClick}>
        Show 4 more
      </SeparatorLabel>
    </Separator>,
  );
  await user.tab();
  expect(screen.getByRole("button", { name: "Show 4 more" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("server-renders without touching window", () => {
  const html = renderToString(
    <Separator variant="fade" labelPosition="start">
      <SeparatorLabel>Today</SeparatorLabel>
    </Separator>,
  );
  expect(html).toContain("Today");
});

it("has no axe violations", async () => {
  render(
    <main>
      <Separator>
        <SeparatorLabel>or</SeparatorLabel>
      </Separator>
      <Separator labelPosition="start" variant="dashed">
        <SeparatorLabel render={<h2 />}>Today</SeparatorLabel>
      </Separator>
      <Separator orientation="vertical" variant="fade">
        <SeparatorLabel render={<button type="button" />}>Show 4 more</SeparatorLabel>
      </Separator>
    </main>,
  );
  await expectNoA11yViolations(document.body);
});
