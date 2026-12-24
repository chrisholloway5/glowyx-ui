import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { statusChip, statusClasses } from "../../lib/status-styles.js";
import { Alert, AlertDescription, AlertTitle } from "./alert.js";

const statuses = ["info", "success", "warning", "error"] as const;
const variants = ["default", ...statuses] as const;

describe("Alert", () => {
  it.each([
    ["default", "status"],
    ["info", "status"],
    ["success", "status"],
    ["warning", "alert"],
    ["error", "alert"],
  ] as const)("announces %s with role %s", (variant, role) => {
    render(
      <Alert variant={variant}>
        <AlertTitle>Payment</AlertTitle>
        <AlertDescription>We emailed you a receipt.</AlertDescription>
      </Alert>,
    );
    expect(screen.getByRole(role)).toHaveTextContent("PaymentWe emailed you a receipt.");
    expect(screen.queryByRole(role === "alert" ? "status" : "alert")).toBeNull();
  });

  it("is a status when no variant is given", () => {
    render(<Alert>Plain</Alert>);
    expect(screen.getByRole("status")).toHaveTextContent("Plain");
  });

  it("takes another role, and none", () => {
    const { rerender } = render(
      <Alert role="status" variant="warning">
        Careful
      </Alert>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-variant", "warning");
    expect(screen.queryByRole("alert")).toBeNull();

    rerender(
      <Alert role="none" variant="warning">
        Careful
      </Alert>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps its role when a wrapper passes an undefined one on", () => {
    const passedOn = { role: undefined };
    render(
      <Alert variant="error" {...passedOn}>
        Failed
      </Alert>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it.each(statuses)("shows the %s icon in a filled chip", (variant) => {
    render(
      <Alert variant={variant}>
        <AlertTitle>Heads up</AlertTitle>
      </Alert>,
    );
    const chip = document.querySelector("[data-slot=alert-icon]");
    expect(chip).toHaveAttribute("aria-hidden", "true");
    expect(chip?.querySelector("svg")).not.toBeNull();
    for (const name of [...statusChip.split(" "), ...statusClasses[variant].split(" ")]) {
      expect(chip, name).toHaveClass(name);
    }
  });

  it("shows no chip by default, a custom icon when given one, and none with icon={null}", () => {
    const { rerender } = render(<Alert>Plain</Alert>);
    expect(document.querySelector("[data-slot=alert-icon]")).toBeNull();

    rerender(<Alert icon={<span data-testid="mark" />}>Custom</Alert>);
    expect(document.querySelector("[data-slot=alert-icon]")).toContainElement(
      screen.getByTestId("mark"),
    );

    rerender(
      <Alert variant="success" icon={null}>
        None
      </Alert>,
    );
    expect(document.querySelector("[data-slot=alert-icon]")).toBeNull();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Alert ref={ref} className="p-8" data-testid="alert">
        Hello
      </Alert>,
    );
    const alert = screen.getByTestId("alert");
    expect(ref.current).toBe(alert);
    expect(alert).toHaveClass(holdHiddenInputs, "p-8");
    expect(alert.className).not.toMatch(/(^|\s)p-4(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(
      <Alert variant="info">
        <AlertTitle>Title</AlertTitle>
        <AlertDescription>Description</AlertDescription>
      </Alert>,
    );
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual([
      "alert",
      "alert-icon",
      "alert-content",
      "alert-title",
      "alert-description",
    ]);
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Alert variant="error">
          <AlertTitle>Failed</AlertTitle>
        </Alert>,
      ),
    ).not.toThrow();
  });

  it.each(variants)("has no axe violations (%s)", async (variant) => {
    render(
      <Alert variant={variant}>
        <AlertTitle>Update available</AlertTitle>
        <AlertDescription>Version 2.4 is ready to install.</AlertDescription>
      </Alert>,
    );
    await expectNoA11yViolations(document.body);
  });
});
