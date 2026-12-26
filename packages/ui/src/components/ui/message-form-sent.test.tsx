import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MessageFormSent } from "./message-form-sent.js";

it("draws the answer alone", async () => {
  const onAgain = vi.fn();
  const ref = createRef<HTMLElement>();
  const { container, rerender } = render(
    <MessageFormSent
      ref={ref}
      className="mt-8"
      email="<img src=x onerror=alert(1)>"
      reply="We answer on Monday."
      headingLevel={3}
      onAgain={onAgain}
    >
      <p>Your number is 77.</p>
    </MessageFormSent>,
  );
  expect(ref.current).toHaveClass("mt-8");
  expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("We have your message");
  expect(ref.current).toHaveTextContent("The answer goes to <img src=x onerror=alert(1)>.");
  expect(ref.current?.querySelector("img")).toBeNull();
  expect(screen.getByText("Your number is 77.")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Send another" }));
  expect(onAgain).toHaveBeenCalledOnce();
  expect(document.body).not.toBe(ref.current);
  await expectNoA11yViolations(container);
  rerender(<MessageFormSent />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(container).toHaveTextContent(/^We have your message$/);
});
