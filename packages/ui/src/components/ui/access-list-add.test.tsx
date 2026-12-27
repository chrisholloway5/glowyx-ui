import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AccessListAdd, type AccessListAddProps } from "./access-list-add.js";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
];
const picker: AccessListAddProps["picker"] = ({ value, onValueChange }) => (
  <button type="button" onClick={() => onValueChange(["ana"])}>
    {value.length} chosen
  </button>
);

describe("AccessListAdd", () => {
  it("adds with a right and a note, and empties itself", async () => {
    const onAdd = vi.fn(async () => {});
    render(<AccessListAdd picker={picker} rights={rights} defaultRight="edit" onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose somebody first");
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Note/ }), " Welcome ");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(["ana"], "edit", "Welcome");
    expect(screen.getByRole("button", { name: "0 chosen" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Note/ })).toHaveValue("");
  });

  it("keeps what was entered when it is refused", async () => {
    let fail: (error: Error) => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          fail = reject;
        }),
    );
    render(<AccessListAdd picker={picker} rights={rights} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    await act(async () => fail(new Error("No seats left")));
    expect(screen.getByRole("alert")).toHaveTextContent("No seats left");
    expect(screen.getByRole("button", { name: "1 chosen" })).toBeInTheDocument();
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    const element = <AccessListAdd picker={picker} rights={rights} onAdd={() => {}} />;
    expect(renderToString(element)).toContain("Add");
    const ref = createRef<HTMLFormElement>();
    const { container } = render(
      <AccessListAdd
        ref={ref}
        className="opacity-90"
        picker={picker}
        rights={rights}
        onAdd={() => {}}
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });
});
