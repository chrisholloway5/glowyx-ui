import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Fragment } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  LocatorMap,
  LocatorMapList,
  LocatorMapPin,
  type LocatorMapPinProps,
  type LocatorMapProps,
} from "./locator-map.js";

afterEach(() => vi.restoreAllMocks());

const lisbon = { value: "lisbon", title: "Lisbon", latitude: 38.72, longitude: -9.14 };
const vienna = { value: "vienna", title: "Vienna", latitude: 48.21, longitude: 16.37 };
/** So close to Vienna that the two stand as one on a map of Europe. */
const bratislava = { value: "bratislava", title: "Bratislava", latitude: 48.15, longitude: 17.11 };

type Pins = readonly (LocatorMapPinProps & { value: string })[];

const Offices = ({
  pins = [
    { ...lisbon, description: "Head office", children: "Rua das Flores 41" },
    { ...vienna, children: <a href="#vienna">Directions</a> },
  ],
  children,
  ...props
}: Partial<LocatorMapProps> & { pins?: Pins }) => (
  <LocatorMap label="Our offices" {...props}>
    {pins.map(({ value, ...pin }) => (
      <LocatorMapPin key={value} value={value} {...pin} />
    ))}
    {children}
  </LocatorMap>
);

const pin = (name: string | RegExp) => {
  const stage = document.querySelector<HTMLElement>("[data-slot=locator-map-stage]");
  if (!stage) throw new Error("there is no map");
  return within(stage).getByRole("button", { name });
};
const list = () => screen.getByRole("list", { name: "Our offices, list" });
const row = (name: string | RegExp) => within(list()).getByRole("button", { name });
const place = (name: string) =>
  pin(name).closest<HTMLElement>("[data-slot=locator-map-place]")?.style;

describe("LocatorMap", () => {
  it("is a figure with a name, a hidden land and a button for each place", () => {
    render(<Offices />);
    const figure = screen.getByRole("figure", { name: "Our offices" });
    expect(figure.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(figure.querySelector("svg path")?.getAttribute("d")).toMatch(/^M/);
    expect(within(figure).getAllByRole("button")).toHaveLength(2);
    expect(pin("Lisbon, Head office")).toHaveAttribute("data-variant", "pin");
    expect(screen.queryByRole("list")).toBeNull();
    // Lisbon is the western and the southern one.
    const [west, east] = [place("Lisbon, Head office"), place("Vienna")];
    expect(Number.parseFloat(west?.insetInlineStart ?? "")).toBeCloseTo(10, 0);
    expect(Number.parseFloat(east?.insetInlineStart ?? "")).toBeCloseTo(90, 0);
    expect(Number.parseFloat(west?.top ?? "")).toBeGreaterThan(Number.parseFloat(east?.top ?? ""));
  });

  it("is drawn whole by a server, and asks nobody for anything", () => {
    const html = renderToString(<Offices list="beside" />);
    for (const text of ['d="M', "Lisbon", "Vienna", "Rua das Flores 41", "Directions"]) {
      expect(html).toContain(text);
    }
    expect(html).not.toMatch(/<(img|image|iframe|script|link|use)\b|url\(|https?:/);
  });

  it("opens the note of a pin on a press, and chooses the place", async () => {
    const onValueChange = vi.fn();
    render(<Offices onValueChange={onValueChange} />);
    const user = userEvent.setup();
    await user.click(pin("Lisbon, Head office"));
    const note = await screen.findByRole("dialog", { name: "Lisbon" });
    expect(note).toHaveAccessibleDescription("Head office");
    expect(note).toHaveTextContent("Rua das Flores 41");
    expect(onValueChange.mock.calls).toEqual([["lisbon"]]);
    expect(pin("Lisbon, Head office")).toHaveAttribute("aria-current", "true");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(pin("Lisbon, Head office")).toHaveFocus();
    expect(pin("Lisbon, Head office")).toHaveAttribute("aria-current", "true");
  });

  it("has the same places as rows, and a row and its pin mark each other", async () => {
    render(<Offices list="beside" />);
    const user = userEvent.setup();
    expect(within(list()).getAllByRole("listitem")).toHaveLength(2);
    expect(list()).toHaveTextContent("Rua das Flores 41");
    expect(within(list()).getByRole("link", { name: "Directions" })).toBeVisible();
    // With a list, the pins have its numbers.
    expect(pin("2, Vienna")).toHaveTextContent("2");
    await user.click(row("Vienna"));
    expect(row("Vienna")).toHaveAttribute("aria-current", "true");
    expect(pin("2, Vienna")).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(pin("1, Lisbon, Head office"));
    expect(row(/^Lisbon/)).toHaveAttribute("aria-current", "true");
    expect(row("Vienna")).not.toHaveAttribute("aria-current");
  });

  it("has no accessibility faults, closed and open", async () => {
    const { container } = render(<Offices list="beside" defaultValue="vienna" />);
    await expectNoA11yViolations(container);
    await userEvent.setup().click(pin("2, Vienna"));
    await expectNoA11yViolations(await screen.findByRole("dialog"));
  });

  it("leaves the choice to a page that keeps it", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Offices list="below" value={null} onValueChange={onValueChange} />,
    );
    await userEvent.setup().click(row("Vienna"));
    expect(onValueChange.mock.calls).toEqual([["vienna"]]);
    expect(row("Vienna")).not.toHaveAttribute("aria-current");
    rerender(<Offices list="below" value="vienna" onValueChange={onValueChange} />);
    expect(row("Vienna")).toHaveAttribute("aria-current", "true");
  });

  it("joins pins that would lie on each other, and lists them on a press", async () => {
    const onValueChange = vi.fn();
    render(<Offices pins={[lisbon, vienna, bratislava]} onValueChange={onValueChange} />);
    const user = userEvent.setup();
    const joined = pin("2 places: Vienna, Bratislava");
    expect(joined).toHaveTextContent("2");
    expect(joined).not.toHaveAttribute("aria-current");
    await user.click(joined);
    const note = await screen.findByRole("dialog", { name: "2 places" });
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(within(note).getByRole("button", { name: "Bratislava" }));
    expect(onValueChange.mock.calls).toEqual([["bratislava"]]);
    expect(joined).toHaveAttribute("aria-current", "true");
    expect(within(note).getByRole("button", { name: "Bratislava" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("keeps a place that can't be in the list, and warns of it by its name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const swapped = { value: "sydney", title: "Sydney", latitude: 151.21, longitude: -33.87 };
    const lost = { value: "lost", title: "Lost", latitude: Number.NaN, longitude: 4 };
    render(<Offices list="below" pins={[lisbon, swapped, lost]} />);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toContain('"Sydney" has no place on earth: latitude 151.21');
    expect(warn.mock.calls[1]?.[0]).toContain('"Lost"');
    expect(within(list()).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list()).getAllByText("Not on this map")).toHaveLength(2);
    expect(document.querySelectorAll("[data-slot=locator-map-place]")).toHaveLength(1);
  });

  it("puts names beside their pins, and one without room into its note", () => {
    const named = [
      { value: "a", title: "Graz", latitude: 47.07, longitude: 15.44, variant: "label" },
      { value: "b", title: "Brussels", latitude: 50.85, longitude: 4.35, variant: "label" },
      { value: "c", title: "Belgrade", latitude: 44.79, longitude: 20.45, variant: "label" },
    ] as const;
    const { rerender } = render(<Offices pins={named} />);
    const side = (name: string) =>
      pin(name).querySelector("[data-slot=locator-map-pin-name]")?.getAttribute("data-side");
    expect(["Graz", "Brussels", "Belgrade"].map(side)).toEqual(["right", "right", "right"]);
    rerender(
      <Offices
        pins={named.map((pin) => ({ ...pin, title: `${pin.title} ${"and round it ".repeat(12)}` }))}
      />,
    );
    expect(side(`Graz ${"and round it ".repeat(12)}`.trim())).toBe("none");
  });

  it("takes pins in fragments, and puts everything else below the map", () => {
    render(
      <LocatorMap label="Our offices">
        <Fragment key="pins">
          <LocatorMapPin {...lisbon} />
          {null}
          {[<LocatorMapPin key="v" {...vienna} />]}
        </Fragment>
        <h3>All offices</h3>
        <LocatorMapList className="max-h-80" />
      </LocatorMap>,
    );
    expect(pin("Lisbon")).toBeVisible();
    expect(pin("Vienna")).toBeVisible();
    expect(list()).toHaveClass("max-h-80");
    const heading = screen.getByRole("heading", { name: "All offices" });
    expect(heading.compareDocumentPosition(list())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(heading.closest("[data-slot=locator-map-layout]")).toBeNull();
  });

  it("gives a pin its own attributes and ref", async () => {
    const onClick = vi.fn();
    const ref = vi.fn();
    render(
      <LocatorMap label="Our offices">
        <LocatorMapPin {...lisbon} ref={ref} id="hq" className="opacity-50" onClick={onClick} />
      </LocatorMap>,
    );
    const button = pin("Lisbon");
    expect(button).toHaveAttribute("id", "hq");
    expect(button).toHaveClass("opacity-50");
    expect(ref).toHaveBeenCalledWith(button);
    await userEvent.setup().click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows the list in place of a picture that can't be loaded, also without one", async () => {
    const town = {
      src: "/town.webp",
      width: 600,
      height: 400,
      bounds: [-10, 38, -8, 39],
    } as const;
    render(<Offices map={town} view="all" pins={[lisbon]} />);
    const picture = document.querySelector("[data-slot=locator-map-picture] img");
    expect(picture).toHaveAttribute("alt", "");
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.error(picture as Element);
    await waitFor(() => expect(row("Lisbon")).toBeVisible());
    expect(document.querySelector("[data-slot=locator-map-stage]")).toBeNull();
  });

  it("shows the next picture after one that couldn't be loaded", async () => {
    const town = (src: string) =>
      ({ src, width: 600, height: 400, bounds: [-10, 38, -8, 39] }) as const;
    const { rerender } = render(<Offices map={town("/old.webp")} pins={[lisbon]} />);
    fireEvent.error(document.querySelector("[data-slot=locator-map-picture] img") as Element);
    await waitFor(() => expect(document.querySelector("img")).toBeNull());
    rerender(<Offices map={town("/new.webp")} pins={[lisbon]} />);
    expect(document.querySelector("img")).toHaveAttribute("src", "/new.webp");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("hands the focus on when pins join or come apart", () => {
    const { rerender } = render(<Offices pins={[lisbon, vienna, bratislava]} />);
    pin("2 places: Vienna, Bratislava").focus();
    rerender(<Offices pins={[lisbon, vienna]} />);
    expect(pin("Vienna")).toHaveFocus();
    rerender(<Offices pins={[lisbon, bratislava, vienna]} />);
    expect(pin("2 places: Bratislava, Vienna")).toHaveFocus();
    // Not from somebody who is elsewhere.
    pin("Lisbon").focus();
    rerender(<Offices pins={[lisbon, vienna]} />);
    expect(pin("Lisbon")).toHaveFocus();
  });

  it("doesn't show a second list beside one of the page's own", async () => {
    const town = { src: "/a.webp", width: 6, height: 4, bounds: [-10, 38, -8, 39] } as const;
    render(
      <Offices map={town} pins={[lisbon]}>
        <div>
          <LocatorMapList />
        </div>
      </Offices>,
    );
    fireEvent.error(document.querySelector("[data-slot=locator-map-picture] img") as Element);
    await waitFor(() => expect(document.querySelector("img")).toBeNull());
    expect(screen.getAllByRole("list")).toHaveLength(1);
  });

  it("stands in a Pan Zoom when people may move it", () => {
    render(<Offices interactive />);
    const view = screen.getByRole("group", { name: "Our offices, map" });
    expect(within(view).getAllByRole("button")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeVisible();
    // Its notes would not be seen over a map that fills the screen.
    expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();
  });

  it("speaks another language", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Offices
        interactive
        list="below"
        pins={[vienna, bratislava, { ...lisbon, latitude: 99 }]}
        map={{ path: "M0 0H9V9H0Z", viewBox: [0, 0, 9, 9], bounds: [10, 40, 60, 60] }}
        view="all"
        labels={{
          map: (label) => `${label}, Karte`,
          list: (label) => `${label}, Liste`,
          joined: (count) => `${count} Orte`,
          outside: "Nicht auf der Karte",
          zoom: { zoomIn: "Näher" },
        }}
      />,
    );
    expect(screen.getByRole("group", { name: "Our offices, Karte" })).toBeVisible();
    expect(screen.getByRole("list", { name: "Our offices, Liste" })).toBeVisible();
    expect(pin("2 Orte: Vienna, Bratislava")).toBeVisible();
    expect(screen.getByText("Nicht auf der Karte")).toBeVisible();
    expect(screen.getByRole("button", { name: "Näher" })).toBeVisible();
  });

  it("says where its parts belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<LocatorMapPin {...lisbon} />)).toThrow(
      "LocatorMapPin must be inside a LocatorMap",
    );
    expect(() =>
      render(
        <LocatorMap label="Our offices">
          <div>
            <LocatorMapPin {...lisbon} />
          </div>
        </LocatorMap>,
      ),
    ).toThrow("LocatorMapPin must be straight inside a LocatorMap");
    expect(() => render(<LocatorMapList />)).toThrow("must be inside a LocatorMap");
  });
});
