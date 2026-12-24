// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CheckboxGroupExample from "../examples/checkbox-group";

afterEach(cleanup);

describe("the checkbox group example", () => {
  it("sends its checked values when it is copied into a form", () => {
    const { container } = render(
      <form>
        <CheckboxGroupExample />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([["notifications", "comments"]]);
  });
});
