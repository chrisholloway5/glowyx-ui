import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ExpandingButton } from "./expanding-button.js";

const icon = <svg aria-hidden="true" data-testid="icon" />;

describe("ExpandingButton", () => {
  it("has the same name open and closed, and has it once", () => {
    const { rerender } = render(<ExpandingButton icon={icon} label="Write" />);
    const button = screen.getByRole("button");
    expect(button).toHaveAccessibleName("Write");
    expect(button).toHaveTextContent(/^Write$/);
    expect(button).not.toHaveAttribute("data-expanded");
    rerender(<ExpandingButton icon={icon} label="Write" expanded reserve={false} />);
    expect(screen.getByRole("button")).toBe(button);
    expect(button).toHaveAttribute("data-expanded");
    expect(button).toHaveAccessibleName("Write");
  });

  it("is a button that doesn't send a form, and does its job on a press", () => {
    const onClick = vi.fn();
    render(<ExpandingButton icon={icon} label="Write" onClick={onClick} />);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is a link with `render`, and not a button", () => {
    const ref = createRef<HTMLElement>();
    render(
      <ExpandingButton ref={ref} icon={icon} label="Contact" render={<a href="/contact" />} />,
    );
    const link = screen.getByRole("link", { name: "Contact" });
    expect(link).toHaveAttribute("href", "/contact");
    expect(link).not.toHaveAttribute("type");
    expect(link).not.toHaveAttribute("role");
    expect(ref.current).toBe(link);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps a link's icon and passes it nothing that only a button knows", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ExpandingButton
        icon={icon}
        label="Contact"
        loading
        disabled
        nativeButton={false}
        focusableWhenDisabled
        render={<a href="/contact" />}
      />,
    );
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    expect(screen.getByRole("link")).not.toHaveAttribute("disabled");
    expect(screen.getByTestId("icon").parentElement).not.toHaveClass("invisible");
  });

  it("stays closed when it is out of use, but doesn't lose its name", () => {
    const onClick = vi.fn();
    render(<ExpandingButton icon={icon} label="Write" disabled onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Write" }));
    expect(screen.getByRole("button")).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows that it works, and keeps its focus and name", () => {
    const onClick = vi.fn();
    render(<ExpandingButton icon={icon} label="Save" loading onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("aria-busy", "true");
    button.focus();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("holds its room without saying the words twice", () => {
    const { container } = render(<ExpandingButton icon={icon} label="Write" reserve />);
    const room = container.firstElementChild;
    expect(room).toHaveAttribute("data-slot", "expanding-button-room");
    expect(room).toHaveTextContent(/^Write$/);
  });

  it("puts the caller's className last, as a function too", () => {
    render(
      <>
        <ExpandingButton icon={icon} label="A" className="caller" />
        <ExpandingButton
          icon={icon}
          label="B"
          disabled
          className={({ disabled }) => (disabled ? "off" : "on")}
        />
        <ExpandingButton icon={icon} label="C" className="caller" render={<a href="/c" />} />
      </>,
    );
    expect([...screen.getByRole("button", { name: "A" }).classList].at(-1)).toBe("caller");
    expect(screen.getByRole("button", { name: "B" })).toHaveClass("off");
    expect([...screen.getByRole("link").classList].at(-1)).toBe("caller");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <>
        <ExpandingButton icon={icon} label="Write" expanded />
        <ExpandingButton icon={icon} label="Search" reserve side="start" />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
