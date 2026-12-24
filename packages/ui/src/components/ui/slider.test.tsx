import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription } from "./field.js";
import { Slider, SliderLabel, type SliderProps, SliderValue } from "./slider.js";

const thumbs = ["Minimum price", "Maximum price"] as const;

/** Checked by tsc, never rendered. */
export function TypeChecks() {
  const [volume, setVolume] = useState(40);
  const [price, setPrice] = useState<number[]>([20, 80]);
  const [fixed, setFixed] = useState<readonly number[]>([20, 80]);
  const ref = createRef<HTMLDivElement>();
  const byDefault: SliderProps = {
    value: 40,
    onValueChange: (value: number | readonly number[]) => value,
  };
  const single: SliderProps<number> = { value: 40, onValueChange: setVolume };
  const props: ComponentProps<typeof Slider> = byDefault;
  return (
    <>
      <Slider ref={ref} value={volume} onValueChange={setVolume} onValueCommitted={setVolume} />
      <Slider value={volume} onValueChange={(value) => setVolume(value + 1)} />
      <Slider defaultValue={40} onValueChange={(value) => value.toFixed()} />
      <Slider value={price} onValueChange={setPrice} />
      <Slider value={price} onValueChange={(value) => setPrice(value)} />
      <Slider value={fixed} onValueChange={setFixed} thumbLabels={thumbs} />
      <Slider />
      <Slider {...props} />
      <Slider {...single} />
      {/* @ts-expect-error one thumb hands back a number, not a list */}
      <Slider value={volume} onValueChange={setPrice} />
      {/* @ts-expect-error a value whose type isn't given may be either */}
      <Slider onValueChange={(value) => value.toFixed()} />
      {/* @ts-expect-error a slider's value is a number */}
      <Slider defaultValue="40" />
    </>
  );
}

function OwnedRange() {
  const [value, setValue] = useState([20, 80]);
  return (
    <Slider
      name="price"
      form="search"
      value={value}
      onValueChange={setValue}
      thumbLabels={["Minimum price", "Maximum price"]}
    />
  );
}

/** Its owner keeps undefined for no number. */
function OwnedVolume() {
  const [volume, setVolume] = useState<number | undefined>(40);
  return (
    <>
      <Slider aria-label="Volume" min={10} value={volume} onValueChange={setVolume} />
      <button type="button" onClick={() => setVolume(undefined)}>
        Clear
      </button>
    </>
  );
}

describe("Slider", () => {
  // thumbAlignment "edge" positions each thumb from measured sizes and keeps it hidden until it
  // has them. jsdom has no layout, so give every element a size.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 20),
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("steps with the arrow keys and jumps with Page Up and End", async () => {
    render(<Slider defaultValue={50} thumbLabels={["Volume"]} />);
    const thumb = await screen.findByRole("slider", { name: "Volume" });
    thumb.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(thumb).toHaveProperty("value", "51");
    await userEvent.keyboard("{PageUp}");
    expect(thumb).toHaveProperty("value", "61");
    await userEvent.keyboard("{End}");
    expect(thumb).toHaveProperty("value", "100");
  });

  it("is named by SliderLabel and shows its value in SliderValue", async () => {
    render(
      <Slider defaultValue={30}>
        <SliderLabel>Zoom</SliderLabel>
        <SliderValue />
      </Slider>,
    );
    expect(await screen.findByRole("slider", { name: "Zoom" })).toBeInTheDocument();
    expect(screen.getByText("30")).toHaveAttribute("data-slot", "slider-value");
  });

  it("renders one named thumb per value for a range", async () => {
    render(<Slider defaultValue={[20, 80]} thumbLabels={["Minimum price", "Maximum price"]} />);
    expect(
      (await screen.findAllByRole("slider")).map((thumb) => thumb.getAttribute("aria-label")),
    ).toEqual(["Minimum price", "Maximum price"]);
  });

  it("gives the root's name to its one thumb, and leaves the group without it", async () => {
    render(
      <>
        <span id="zoom">Zoom</span>
        <Slider defaultValue={40} aria-label="Volume" />
        <Slider defaultValue={[40]} aria-labelledby="zoom" />
      </>,
    );
    expect(await screen.findByRole("slider", { name: "Volume" })).toBeInTheDocument();
    expect(await screen.findByRole("slider", { name: "Zoom" })).toBeInTheDocument();
    for (const group of screen.getAllByRole("group")) {
      expect(group).not.toHaveAccessibleName();
    }
  });

  it("keeps the root's name on the group when the thumbs have names of their own", async () => {
    render(
      <>
        <Slider
          defaultValue={[20, 80]}
          aria-label="Price"
          thumbLabels={["Minimum price", "Maximum price"]}
        />
        <Slider defaultValue={40} aria-label="Sound" thumbLabels={["Volume"]} />
      </>,
    );
    expect(await screen.findByRole("slider", { name: "Minimum price" })).toBeInTheDocument();
    expect(await screen.findByRole("slider", { name: "Volume" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Price" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Sound" })).toBeInTheDocument();
  });

  it("puts the root's description on its one thumb, beside a Field's own", async () => {
    render(
      <>
        <span id="help">Changes every sound.</span>
        <Slider defaultValue={40} aria-label="Volume" aria-describedby="help" />
        <Slider defaultValue={40} thumbLabels={["Balance"]} aria-describedby="help" />
        <Field>
          <Slider defaultValue={40} aria-label="Bass" aria-describedby="help" />
          <FieldDescription>Below 200 Hz.</FieldDescription>
        </Field>
        <Slider
          defaultValue={[20, 80]}
          aria-label="Price"
          aria-describedby="help"
          thumbLabels={["Minimum price", "Maximum price"]}
        />
      </>,
    );
    const thumb = (name: string) => screen.findByRole("slider", { name });
    expect(await thumb("Volume")).toHaveAccessibleDescription("Changes every sound.");
    expect(await thumb("Balance")).toHaveAccessibleDescription("Changes every sound.");
    expect(await thumb("Bass")).toHaveAccessibleDescription("Changes every sound. Below 200 Hz.");
    // It describes the range as a whole, so it stays on the group.
    expect(await thumb("Minimum price")).not.toHaveAccessibleDescription();
    expect(screen.getByRole("group", { name: "Price" })).toHaveAccessibleDescription(
      "Changes every sound.",
    );
  });

  it("is controlled through value and onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<Slider value={50} onValueChange={onValueChange} thumbLabels={["Volume"]} />);
    const thumb = await screen.findByRole("slider", { name: "Volume" });
    thumb.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenCalledWith(51, expect.anything());
    expect(thumb).toHaveProperty("value", "50");
  });

  it("goes back to its start when its owner takes the number back, also after a change", async () => {
    render(<OwnedVolume />);
    const thumb = await screen.findByRole("slider", { name: "Volume" });
    thumb.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(thumb).toHaveValue("41");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(thumb).toHaveValue("10");
  });

  it("lays out vertically when orientation is vertical", async () => {
    const { container } = render(
      <Slider defaultValue={50} orientation="vertical" thumbLabels={["Volume"]} />,
    );
    expect(container.querySelector("[data-slot=slider]")).toHaveAttribute(
      "data-orientation",
      "vertical",
    );
    expect(await screen.findByRole("slider", { name: "Volume" })).toHaveAttribute(
      "aria-orientation",
      "vertical",
    );
  });

  it("renders the header only when there are children", () => {
    const { container, rerender } = render(<Slider defaultValue={50} thumbLabels={["Volume"]} />);
    expect(container.querySelector("[data-slot=slider-header]")).toBeNull();
    rerender(
      <Slider defaultValue={50}>
        <SliderLabel>Volume</SliderLabel>
      </Slider>,
    );
    expect(container.querySelector("[data-slot=slider-header]")).not.toBeNull();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Slider ref={ref} defaultValue={50} thumbLabels={["Volume"]} className="w-48" />,
    );
    const root = container.querySelector("[data-slot=slider]") as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root.className).toContain("w-48");
  });

  it("hands inputRef the first thumb's input, which takes the focus", async () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <Slider
        inputRef={inputRef}
        defaultValue={[20, 80]}
        thumbLabels={["Minimum price", "Maximum price"]}
      />,
    );
    const first = await screen.findByRole("slider", { name: "Minimum price" });
    inputRef.current?.focus();
    expect(first).toHaveFocus();
  });

  it("puts data-slot on every part", () => {
    const { container } = render(
      <Slider defaultValue={50}>
        <SliderLabel>Volume</SliderLabel>
        <SliderValue />
      </Slider>,
    );
    for (const slot of [
      "slider",
      "slider-header",
      "slider-label",
      "slider-value",
      "slider-control",
      "slider-track",
      "slider-range",
      "slider-thumb",
    ]) {
      expect(container.querySelector(`[data-slot=${slot}]`), slot).not.toBeNull();
    }
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Slider defaultValue={50}>
          <SliderLabel>Volume</SliderLabel>
          <SliderValue />
        </Slider>,
      ),
    ).not.toThrow();
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <Slider name="volume" defaultValue={40} thumbLabels={["Volume"]} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("volume")).toBe("40");
  });

  describe("when its form resets", () => {
    const reset = () => userEvent.click(screen.getByRole("button", { name: "Reset" }));
    /** What the thumbs say, then what the form would submit. */
    const values = () => {
      const form = document.querySelector("form") as HTMLFormElement;
      return {
        shown: screen.getAllByRole<HTMLInputElement>("slider").map((thumb) => thumb.value),
        submitted: new FormData(form).getAll("price"),
      };
    };

    it("goes back to its default, with one thumb and with two", async () => {
      const { rerender } = render(
        <form>
          <Slider name="price" defaultValue={40} thumbLabels={["Price"]} />
          <button type="reset">Reset</button>
        </form>,
      );
      (await screen.findByRole("slider", { name: "Price" })).focus();
      await userEvent.keyboard("{End}");
      expect(values()).toEqual({ shown: ["100"], submitted: ["100"] });
      await reset();
      expect(values()).toEqual({ shown: ["40"], submitted: ["40"] });

      rerender(
        <form>
          <Slider
            key="range"
            name="price"
            defaultValue={[20, 80]}
            thumbLabels={["Minimum price", "Maximum price"]}
          />
          <button type="reset">Reset</button>
        </form>,
      );
      (await screen.findByRole("slider", { name: "Maximum price" })).focus();
      await userEvent.keyboard("{End}");
      expect(values()).toEqual({ shown: ["20", "100"], submitted: ["20", "100"] });
      await reset();
      expect(values()).toEqual({ shown: ["20", "80"], submitted: ["20", "80"] });
    });

    it("keeps the focus on the thumb that had it, and inputRef on the first", async () => {
      const inputRef = createRef<HTMLInputElement>();
      render(
        <form>
          <Slider
            inputRef={inputRef}
            defaultValue={[20, 80]}
            thumbLabels={["Minimum price", "Maximum price"]}
          />
        </form>,
      );
      (await screen.findByRole("slider", { name: "Maximum price" })).focus();
      await userEvent.keyboard("{End}");
      await act(async () => document.querySelector("form")?.reset());
      const [first, second] = screen.getAllByRole("slider");
      expect(second).toHaveProperty("value", "80");
      expect(second).toHaveFocus();
      expect(inputRef.current).toBe(first);
    });

    it("keeps the value its owner holds, and follows a form linked by id", async () => {
      render(
        <>
          <form id="search">
            <button type="reset">Reset</button>
          </form>
          <OwnedRange />
        </>,
      );
      (await screen.findByRole("slider", { name: "Maximum price" })).focus();
      await userEvent.keyboard("{End}");
      await reset();
      expect(values()).toEqual({ shown: ["20", "100"], submitted: ["20", "100"] });
    });
  });

  it("is named and described inside a Field", async () => {
    render(
      <Field>
        <Slider defaultValue={50}>
          <SliderLabel>Zoom</SliderLabel>
        </Slider>
        <FieldDescription>Sizes the whole interface.</FieldDescription>
      </Field>,
    );
    expect(await screen.findByRole("slider", { name: "Zoom" })).toHaveAccessibleDescription(
      "Sizes the whole interface.",
    );
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Slider defaultValue={50}>
          <SliderLabel>Zoom</SliderLabel>
          <SliderValue />
        </Slider>
        <Slider defaultValue={[20, 80]} thumbLabels={["Minimum price", "Maximum price"]} />
        <Slider defaultValue={50} disabled thumbLabels={["Volume"]} />
        <Slider defaultValue={50} aria-label="Brightness" />
        <span id="contrast">Contrast</span>
        <Slider defaultValue={50} aria-labelledby="contrast" />
        <span id="price">Price</span>
        <Slider
          defaultValue={[20, 80]}
          aria-labelledby="price"
          thumbLabels={["Lowest price", "Highest price"]}
        />
      </>,
    );
    expect(await screen.findAllByRole("slider")).toHaveLength(8);
    await expectNoA11yViolations(container);
  });
});
