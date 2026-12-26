import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FieldsetLegend } from "./field.js";
import { Form } from "./form.js";
import {
  RangeFilter,
  RangeFilterFields,
  RangeFilterHistogram,
  type RangeFilterProps,
  RangeFilterSlider,
  type RangeFilterValue,
} from "./range-filter.js";

const box = (name: string) => screen.getByRole("textbox", { name });
const thumb = (name: string) => screen.findByRole<HTMLInputElement>("slider", { name });
const part = (slot: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot=${slot}]`)];
const counts = [10, 40, 30, 15, 5];

function Price(props: Partial<RangeFilterProps>) {
  return (
    <RangeFilter
      max={500}
      step={10}
      locale="en-US"
      labels={{ lowest: "Lowest price", highest: "Highest price" }}
      {...props}
    >
      <FieldsetLegend>Price</FieldsetLegend>
      <RangeFilterHistogram counts={counts} />
      <RangeFilterSlider />
      <RangeFilterFields />
    </RangeFilter>
  );
}

function Controlled() {
  const [value, setValue] = useState<RangeFilterValue>([20, 80]);
  return (
    <>
      <Price value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setValue([null, 60])}>
        Up to 60
      </button>
    </>
  );
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 220, 20),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Presses the track at the first x and drags to the others. */
function drag(...points: [number, ...number[]]) {
  for (const one of part("slider-thumb")) {
    one.getBoundingClientRect = () => new DOMRect(0, 0, 20, 20);
  }
  const at = (clientX: number) => ({ clientX, button: 0, buttons: 1, pointerId: 0 });
  fireEvent.pointerDown(part("slider-control")[0] as HTMLElement, at(points[0]));
  for (const x of points.slice(1)) fireEvent.pointerMove(document, at(x));
  fireEvent.pointerUp(document, at(points[points.length - 1] as number));
}

describe("names", () => {
  it("gives the group and each control a name of its own", async () => {
    const { container } = render(<Price defaultValue={[50, 200]} />);
    expect(screen.getByRole("group", { name: "Price" })).toBeInTheDocument();
    expect(await thumb("Lowest price")).toHaveAttribute("aria-valuetext", "50");
    expect(await thumb("Highest price")).toHaveAttribute("aria-valuetext", "200");
    expect(box("From")).toHaveValue("50");
    expect(box("To")).toHaveValue("200");
    await expectNoA11yViolations(container);
  });

  it("says that an end is open", async () => {
    render(<Price />);
    expect(await thumb("Lowest price")).toHaveAttribute("aria-valuetext", "0");
    expect(await thumb("Highest price")).toHaveAttribute("aria-valuetext", "500+");
    expect(box("To")).toHaveValue("");
    expect(box("To")).toHaveAttribute("placeholder", "500+");
  });

  it("says the same words on a server, and none of its own", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(
      <Price locale="de-DE" value={[50, null]} labels={{ open: (limit) => `ab ${limit}` }} />,
    );
    const said = [...page.querySelectorAll("[type=range]")].map((one) =>
      one.getAttribute("aria-valuetext"),
    );
    expect(said).toEqual(["50", "ab 500"]);
    expect(page.innerHTML).not.toMatch(/ range"|Decrease|Increase/);
  });

  it("promises nothing about the end of a filter that has no limits", () => {
    render(
      <RangeFilter>
        <RangeFilterFields />
      </RangeFilter>,
    );
    expect(box("To")).not.toHaveAttribute("placeholder");
  });
});

describe("the slider", () => {
  it("gives null at the end of the scale, and at its beginning", async () => {
    const onValueChange = vi.fn();
    render(<Price defaultValue={[10, 490]} onValueChange={onValueChange} />);
    (await thumb("Highest price")).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([10, null]);
    (await thumb("Lowest price")).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([null, null]);
  });

  it("commits once for a drag", () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(<Price onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
    drag(50, 70, 90, 110);
    expect(onValueChange.mock.calls.length).toBeGreaterThan(2);
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    // Which thumb it was, jsdom can't say: it has no places.
    expect(onValueCommitted.mock.lastCall?.[0]).toContain(250);
  });

  it("keeps a value outside its limits until its own thumb moves", async () => {
    const onValueChange = vi.fn();
    render(<Price defaultValue={[20, 800]} onValueChange={onValueChange} />);
    expect(await thumb("Highest price")).toHaveValue("500");
    expect(box("To")).toHaveValue("800");
    (await thumb("Lowest price")).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([30, 800]);
  });

  it("can be told no", async () => {
    render(<Price defaultValue={[20, 80]} onValueChange={(_, details) => details.cancel()} />);
    const lowest = await thumb("Lowest price");
    lowest.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(lowest).toHaveValue("20");
    await userEvent.type(box("From"), "5{Enter}");
    expect(box("From")).toHaveValue("20");
  });

  it("is disabled when its limits are equal, and says why", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<Price min={20} max={20} />);
    const lowest = await thumb("Lowest price");
    expect(lowest).toBeDisabled();
    expect(lowest).toHaveAttribute("aria-valuetext", "20");
    expect(screen.getByText("All at 20")).toBeInTheDocument();
    expect(box("From")).toBeEnabled();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("the fields", () => {
  it("take a number over when they are left, and on Enter", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(<Price onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
    await userEvent.type(box("From"), "120");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([120, null]);
    await userEvent.keyboard("37{Enter}5");
    // In order at once, and the focus is still there.
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([37, 120]);
    expect(onValueCommitted).toHaveBeenCalledTimes(2);
    expect(box("To")).toHaveFocus();
  });

  it("put crossed numbers in order, but not before both are typed", async () => {
    const onValueChange = vi.fn();
    render(<Price defaultValue={[100, 200]} onValueChange={onValueChange} />);
    await userEvent.clear(box("From"));
    await userEvent.type(box("From"), "300");
    await userEvent.tab();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box("From")).toHaveValue("300");
    await userEvent.keyboard("400");
    await userEvent.tab();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.lastCall?.[0]).toEqual([300, 400]);

    await userEvent.clear(box("From"));
    await userEvent.type(box("From"), "450");
    await userEvent.click(document.body);
    expect(onValueChange.mock.lastCall?.[0]).toEqual([400, 450]);
    expect(box("From")).toHaveValue("400");
  });

  it("keep crossed numbers with a message instead, and hold back the form", async () => {
    const onValueChange = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Price swapOnBlur={false} defaultValue={[null, 200]} onValueChange={onValueChange} />
        <button type="submit">Search</button>
      </form>,
    );
    await userEvent.type(box("From"), "300");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getByRole("alert")).toHaveTextContent("“From” can't be more than “To”.");
    expect(box("From")).toHaveAccessibleDescription(/can't be more/);
    expect(box("From")).toBeInvalid();
    expect(box("From")).toHaveValue("300");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.clear(box("From"));
    await userEvent.type(box("From"), "50");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onValueChange.mock.lastCall?.[0]).toEqual([50, 200]);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("open an end when they are emptied, and keep a number past the limits", async () => {
    const onValueCommitted = vi.fn();
    render(<Price defaultValue={[50, 200]} onValueCommitted={onValueCommitted} />);
    await userEvent.clear(box("From"));
    await userEvent.tab();
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([null, 200]);
    await userEvent.clear(box("To"));
    await userEvent.keyboard("800{Enter}");
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([null, 800]);
    expect(box("To")).toHaveValue("800");
  });

  it("begin at the limit with an arrow key, and stay inside", async () => {
    const onValueCommitted = vi.fn();
    render(<Price min={100} onValueCommitted={onValueCommitted} />);
    await userEvent.click(box("From"));
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([100, null]);
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([110, null]);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([100, null]);
    await userEvent.click(box("To"));
    await userEvent.keyboard("{ArrowDown}");
    expect(onValueCommitted.mock.lastCall?.[0]).toEqual([100, 500]);
  });

  it("follow the slider and the page", async () => {
    render(<Controlled />);
    (await thumb("Lowest price")).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(box("From")).toHaveValue("30");
    await userEvent.click(screen.getByRole("button", { name: "Up to 60" }));
    expect(box("From")).toHaveValue("");
    expect(box("To")).toHaveValue("60");
  });
});

describe("the bars", () => {
  const cut = () => {
    const { style } = part("range-filter-histogram")[0] as HTMLElement;
    return [style.getPropertyValue("--range-from"), style.getPropertyValue("--range-to")];
  };

  it("are cut at the edges of the range", () => {
    const { rerender } = render(<Price value={[100, 350]} />);
    expect(cut()).toEqual(["0.2", "0.7"]);
    expect(part("range-filter-summary")[0]).toHaveTextContent(
      "About 78 of 100 between 100 and 350",
    );
    rerender(<Price value={[100, 400]} />);
    expect(part("range-filter-summary")[0]).toHaveTextContent("85 of 100 between 100 and 400");
    rerender(<Price value={[100, null]} />);
    expect(cut()).toEqual(["0.2", "1"]);
    expect(part("range-filter-summary")[0]).toHaveTextContent("90 of 100 between 100 and 500+");
  });

  it("leave a gap for 0 and stay visible beside a huge one", () => {
    render(
      <RangeFilter>
        <RangeFilterHistogram counts={[0, 1, 90_000]} />
      </RangeFilter>,
    );
    const [none, one, huge] = part("range-filter-bar") as [HTMLElement, HTMLElement, HTMLElement];
    expect(none.style.height).toBe("0px");
    expect(none).not.toHaveClass("min-h-0.5");
    expect(one).toHaveClass("min-h-0.5");
    expect(huge.style.height).toBe("100%");
  });

  it("say when nothing is there", () => {
    render(
      <RangeFilter>
        <RangeFilterHistogram counts={[0, 0, 0]} />
      </RangeFilter>,
    );
    expect(part("range-filter-bar")).toHaveLength(0);
    expect(part("range-filter-empty")[0]).toHaveTextContent("No results");
  });

  it("tell who moves a thumb how many are left, and nobody else", async () => {
    const { rerender } = render(<Price />);
    const said = () => part("announcer").map((one) => one.textContent);
    const lowest = await thumb("Lowest price");
    vi.useFakeTimers();
    rerender(<Price value={[100, null]} />);
    act(() => vi.advanceTimersByTime(1500));
    expect(said()).toEqual([""]);
    act(() => lowest.focus());
    rerender(<Price value={[200, null]} />);
    act(() => vi.advanceTimersByTime(1500));
    expect(said()).toEqual(["50 of 100 between 200 and 500+"]);
    vi.useRealTimers();
  });
});

describe("in a form", () => {
  it("sends what is set, leaves out an open end, and goes back on reset", async () => {
    render(
      <Form data-testid="form">
        <Price names={["min", "max"]} defaultValue={[50, null]} />
        <button type="reset">Reset</button>
      </Form>,
    );
    const sent = () => [...new FormData(screen.getByTestId("form") as HTMLFormElement)];
    expect(sent()).toEqual([["min", "50"]]);
    await userEvent.type(box("To"), "800{Enter}");
    expect(sent()).toEqual([
      ["min", "50"],
      ["max", "800"],
    ]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(sent()).toEqual([["min", "50"]]));
    expect(box("To")).toHaveValue("");
  });

  it("forgets crossed numbers on reset, also when the range is still the first one", async () => {
    render(
      <form>
        <RangeFilter defaultValue={[10, 20]} swapOnBlur={false} names={["price", "price"]}>
          <RangeFilterFields />
        </RangeFilter>
        <button type="reset">Reset</button>
      </form>,
    );
    // The field is another one after a reset.
    const from = () => screen.getByLabelText<HTMLInputElement>("From");
    await userEvent.clear(from());
    await userEvent.type(from(), "50");
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(from()).toHaveValue("10"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(from().validationMessage).toBe("");
  });

  it("isn't held back by a number past the limits or between two steps", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Price defaultValue={[33, 1234]} />
        <button type="submit">Search</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it("is held back by crossed numbers in a Form too", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Price swapOnBlur={false} defaultValue={[null, 200]} />
        <button type="submit">Search</button>
      </Form>,
    );
    await userEvent.type(box("From"), "300");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  it("disables every part", async () => {
    render(<Price disabled names={["min", "max"]} defaultValue={[50, 200]} />);
    expect(box("From")).toBeDisabled();
    expect(box("To")).toBeDisabled();
    expect(await thumb("Lowest price")).toBeDisabled();
  });

  it("marks every part as invalid", async () => {
    render(<Price invalid />);
    expect(box("From")).toBeInvalid();
    expect(await thumb("Highest price")).toBeInvalid();
  });
});

it("renders on a server and says when a part stands alone", () => {
  expect(renderToString(<Price defaultValue={[50, 200]} />)).toContain("About");
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<RangeFilterFields />)).toThrow("must stand inside a RangeFilter");
});
