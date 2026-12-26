import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createElement, Fragment, type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents, referenceTo } from "../../../test/from-server.js";
import { setReducedMotion } from "../../../test/observers.js";
import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  type CarouselProps,
  CarouselRotation,
  CarouselSlide,
  CarouselViewport,
  useCarousel,
} from "./carousel.js";

afterEach(() => {
  vi.restoreAllMocks();
  setReducedMotion(false);
});

const names = ["Harbour", "Hills", "Street", "Table", "Studio", "Stage", "Dish", "Gym"];

const slides = (count: number) =>
  names.slice(0, count).map((name) => (
    <CarouselSlide key={name}>
      <a href={`#${name}`}>{name}</a>
    </CarouselSlide>
  ));

/** jsdom lays nothing out, so what is known without a browser is what is tested here. */
const rooms = (count: number, props: Partial<CarouselProps> = {}, more?: ReactNode) => (
  <Carousel label="Rooms" {...props}>
    <CarouselViewport>{slides(count)}</CarouselViewport>
    <CarouselPrevious />
    <CarouselNext />
    {more ?? <CarouselIndicator />}
  </Carousel>
);

/** One slide that remembers the name it began with. */
function Named({ name }: { name: string }) {
  const [first] = useState(name);
  return <CarouselSlide>{first}</CarouselSlide>;
}

const drawn = vi.fn();
function Counted({ at }: { at: number }) {
  drawn(at);
  return <CarouselSlide>{at}</CarouselSlide>;
}

let carousel: ReturnType<typeof useCarousel> | undefined;
function Own() {
  carousel = useCarousel();
  return null;
}

const Inside = () => <CarouselViewport>{slides(3)}</CarouselViewport>;
const Several = () => <>{slides(3)}</>;

const view = () => screen.getByRole("group", { name: "Slides" });
const all = () => [...view().children] as HTMLElement[];
const next = () => screen.getByRole("button", { name: "Next slide" });
const previous = () => screen.getByRole("button", { name: "Previous slide" });
const current = () => all().findIndex((slide) => "current" in slide.dataset);

describe("Carousel", () => {
  it("is a named carousel of named slides", async () => {
    const { container } = render(rooms(3));
    const root = screen.getByRole("region", { name: "Rooms" });
    expect(root).toHaveAttribute("aria-roledescription", "carousel");
    const each = all();
    expect(each).toHaveLength(3);
    for (const [at, slide] of each.entries()) {
      expect(slide).toHaveAttribute("role", "group");
      expect(slide).toHaveAttribute("aria-roledescription", "slide");
      expect(slide).toHaveAccessibleName(`${at + 1} of 3`);
    }
    expect(view()).toHaveAttribute("aria-live", "polite");
    await expectNoA11yViolations(container);
  });

  it("moves by its buttons and its dots, and tells the number", async () => {
    const onIndexChange = vi.fn();
    render(rooms(4, { onIndexChange }));
    expect(current()).toBe(0);
    expect(previous()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(next());
    expect(current()).toBe(1);
    await userEvent.click(screen.getByRole("button", { name: "Go to 4 of 4" }));
    expect(current()).toBe(3);
    expect(next()).toHaveAttribute("aria-disabled", "true");
    // It stays where it is, and keeps the focus.
    await userEvent.click(next());
    expect(next()).toHaveFocus();
    await userEvent.click(previous());
    expect(onIndexChange.mock.calls).toEqual([[1], [3], [2]]);
  });

  it("shows the slide that whoever keeps the number says", async () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(rooms(4, { index: 2, onIndexChange }));
    expect(current()).toBe(2);
    await userEvent.click(next());
    expect(onIndexChange).toHaveBeenLastCalledWith(3);
    expect(current()).toBe(2);
    rerender(rooms(4, { index: 0, onIndexChange }));
    expect(current()).toBe(0);
  });

  it.each([
    [9, 3],
    [-2, 0],
    [1.7, 1],
    [Number.NaN, 0],
  ])("takes %s for a slide that there is", (index, slide) => {
    render(rooms(4, { index }));
    expect(current()).toBe(slide);
  });

  it("goes round only when it is asked to", async () => {
    const { unmount } = render(rooms(3, { loop: true }));
    expect(previous()).not.toHaveAttribute("aria-disabled");
    await userEvent.click(previous());
    expect(current()).toBe(2);
    await userEvent.click(next());
    expect(current()).toBe(0);
    unmount();
    render(rooms(3));
    await userEvent.click(previous());
    expect(current()).toBe(0);
  });

  it.each([0, 1])("has no controls with %s slides, and is no stop for the keys", (count) => {
    render(rooms(count, { loop: true }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(view()).not.toHaveAttribute("tabindex");
  });

  it("has none when all of them are in view", () => {
    render(rooms(3, { perView: 3 }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("goes on by several, and by all that are in view", async () => {
    const { unmount } = render(rooms(8, { perView: 3, perMove: 2 }));
    expect(screen.getAllByRole("button", { name: /Go to/ })).toHaveLength(4);
    await userEvent.click(next());
    expect(current()).toBe(2);
    unmount();
    render(rooms(8, { perView: 3, perMove: "page" }));
    const dots = screen.getAllByRole("button", { name: /Go to/ });
    expect(dots.map((dot) => dot.getAttribute("aria-label"))).toEqual([
      "Go to 1 of 8",
      "Go to 4 of 8",
      "Go to 6 of 8",
    ]);
    await userEvent.click(next());
    await userEvent.click(next());
    expect(current()).toBe(5);
    expect(next()).toHaveAttribute("aria-disabled", "true");
  });

  it("says which slide leads the row, by the name that its dot has", () => {
    vi.useFakeTimers();
    render(rooms(8, { perView: 3, perMove: "page" }));
    fireEvent.click(screen.getByRole("button", { name: "Go to 4 of 8" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toHaveTextContent("4 of 8");
    vi.useRealTimers();
  });

  it("takes the arrow keys, Home and End when the row has the focus", async () => {
    render(rooms(4));
    view().focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(current()).toBe(2);
    await userEvent.keyboard("{ArrowLeft}");
    expect(current()).toBe(1);
    await userEvent.keyboard("{End}");
    expect(current()).toBe(3);
    await userEvent.keyboard("{Home}{ArrowDown}{Control>}{ArrowRight}{/Control}");
    expect(current()).toBe(0);
    screen.getByRole("link", { name: "Harbour" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(current()).toBe(0);
  });

  it("leaves a key alone that its owner has taken", async () => {
    render(
      <Carousel label="Rooms">
        <CarouselViewport onKeyDown={(event) => event.preventDefault()}>
          {slides(3)}
        </CarouselViewport>
      </Carousel>,
    );
    view().focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(current()).toBe(0);
  });

  it("makes the slides out of view inert, where one fills it", async () => {
    const { unmount } = render(rooms(3));
    const inert = () => all().map((slide) => slide.hasAttribute("inert"));
    expect(inert()).toEqual([false, true, true]);
    screen.getByRole("link", { name: "Harbour" }).focus();
    await act(async () => next().click());
    expect(inert()).toEqual([true, false, true]);
    // What had the focus is out of reach now.
    expect(view()).toHaveFocus();
    unmount();
    render(rooms(8, { perView: 2 }));
    expect(inert()).not.toContain(true);
    expect(view()).not.toHaveAttribute("aria-live");
  });

  it("keeps a slide's own name and role", () => {
    render(
      <Carousel label="Rooms">
        <CarouselViewport>
          <CarouselSlide aria-label="The harbour" />
          <CarouselSlide aria-labelledby="title">
            <h3 id="title">The hills</h3>
          </CarouselSlide>
          <CarouselSlide role="tabpanel" aria-roledescription={undefined} />
        </CarouselViewport>
      </Carousel>,
    );
    const [first, second, third] = all();
    expect(first).toHaveAccessibleName("The harbour");
    expect(second).toHaveAccessibleName("The hills");
    expect(third).toHaveAttribute("role", "tabpanel");
    expect(third).not.toHaveAttribute("aria-roledescription");
  });

  it("finds slides in fragments, and keeps their state when others come before them", () => {
    const list = (before: boolean) => (
      <Carousel label="Rooms">
        <CarouselViewport>
          {before && <CarouselSlide key="new">New</CarouselSlide>}
          <Fragment key="both">
            {names.slice(0, 2).map((name) => (
              <Named key={name} name={name} />
            ))}
          </Fragment>
          {false}
        </CarouselViewport>
      </Carousel>
    );
    const { rerender } = render(list(false));
    const [first] = all();
    expect(all().map((slide) => slide.textContent)).toEqual(["Harbour", "Hills"]);
    rerender(list(true));
    expect(all().map((slide) => slide.textContent)).toEqual(["New", "Harbour", "Hills"]);
    expect(all()[1]).toBe(first);
    expect(all()[1]).toHaveAccessibleName("2 of 3");
  });

  it("draws only the slides that change, of a thousand", async () => {
    const thumbnail = vi.fn((at: number) => <img alt={`Room ${at}`} src="data:," />);
    render(
      <Carousel label="Rooms">
        <CarouselViewport>
          {Array.from({ length: 1000 }, (_, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they are never put in another order
            <Counted key={at} at={at} />
          ))}
        </CarouselViewport>
        <CarouselNext />
        <CarouselIndicator variant="thumbnails" renderThumbnail={thumbnail} />
      </Carousel>,
    );
    expect(all()).toHaveLength(1000);
    drawn.mockClear();
    thumbnail.mockClear();
    await userEvent.click(next());
    expect(current()).toBe(1);
    expect(drawn).not.toHaveBeenCalled();
    expect(thumbnail.mock.calls.length).toBeLessThanOrEqual(4);
  });

  it("says its words in another language", () => {
    render(
      <Carousel
        label="Zimmer"
        interval={5000}
        labels={{
          carousel: "Karussell",
          slide: "Folie",
          slides: "Folien",
          position: (at, count) => `${at} von ${count}`,
          previous: "Zurück",
          next: "Weiter",
          choose: "Folie wählen",
          goTo: (at, count) => `Zu ${at} von ${count}`,
          start: "Starten",
          stop: "Anhalten",
        }}
      >
        <CarouselRotation />
        <CarouselViewport>{slides(2)}</CarouselViewport>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselIndicator />
      </Carousel>,
    );
    expect(screen.getByRole("region")).toHaveAttribute("aria-roledescription", "Karussell");
    expect(screen.getByRole("group", { name: "Folien" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "1 von 2" })).toHaveAttribute(
      "aria-roledescription",
      "Folie",
    );
    expect(screen.getByRole("group", { name: "Folie wählen" })).toBeInTheDocument();
    const buttons = screen
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(buttons).toEqual(["Anhalten", "Zurück", "Weiter", "Zu 1 von 2", "Zu 2 von 2"]);
  });

  it("tells a control of your own where it is, and goes where that says", async () => {
    render(rooms(8, { perView: 3 }, <Own />));
    expect(carousel).toMatchObject({
      index: 0,
      count: 8,
      stops: [0, 1, 2, 3, 4, 5],
      canPrevious: false,
      canNext: true,
    });
    act(() => carousel?.goTo(99, { instant: true }));
    // The last slide, which stands at the last stop.
    expect(carousel).toMatchObject({ index: 7, canNext: false, canPrevious: true });
    act(() => carousel?.previous());
    expect(carousel?.index).toBe(4);
    act(() => carousel?.goTo(-4));
    expect(carousel?.index).toBe(0);
  });

  it("explains itself outside its Carousel", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<CarouselNext />)).toThrow("A CarouselNext goes inside a <Carousel>.");
    expect(() => render(<CarouselSlide />)).toThrow(
      "A CarouselSlide goes inside a <CarouselViewport>.",
    );
  });
});

describe("CarouselIndicator", () => {
  const indicator = () =>
    document.querySelector<HTMLElement>("[data-slot=carousel-indicator]") as HTMLElement;

  it("counts, and says so in words", async () => {
    render(rooms(8, { perView: 3 }, <CarouselIndicator variant="count" />));
    expect(indicator()).toHaveTextContent("1 of 6");
    await userEvent.click(next());
    expect(indicator()).toHaveTextContent("2 of 6");
  });

  it("is a line with the place as its name", () => {
    render(rooms(4, { defaultIndex: 1 }, <CarouselIndicator variant="progress" />));
    expect(screen.getByRole("img", { name: "2 of 4" })).toBe(indicator());
    expect(indicator().querySelector("span")?.style.transform).toBe("scaleX(0.5)");
  });

  it("takes the names of the thumbnails from their pictures", async () => {
    const { container } = render(
      rooms(
        3,
        {},
        <CarouselIndicator
          variant="thumbnails"
          renderThumbnail={(at) => <img alt={`The ${names[at]}`} src="data:," />}
        />,
      ),
    );
    const group = screen.getByRole("group", { name: "Choose a slide" });
    const [first, second] = within(group).getAllByRole("button");
    expect(first).toHaveAccessibleName("The Harbour");
    expect(first).toHaveAttribute("aria-current", "true");
    await userEvent.click(second as HTMLElement);
    expect(second).toHaveAttribute("aria-current", "true");
    expect(first).not.toHaveAttribute("aria-current");
    expect(current()).toBe(1);
    await expectNoA11yViolations(container);
  });

  it("names thumbnails without a picture by their number", () => {
    render(rooms(2, {}, <CarouselIndicator variant="thumbnails" />));
    expect(screen.getByRole("button", { name: "Go to 2 of 2" })).toHaveTextContent("2");
  });
});

describe("a rotating Carousel", () => {
  it("has a button that stops it, and none with reduced motion", async () => {
    const list = rooms(3, { interval: 5000 }, <CarouselRotation />);
    const { unmount } = render(list);
    const button = screen.getByRole("button", { name: "Stop rotation" });
    expect(button).not.toHaveAttribute("aria-pressed");
    expect(view()).toHaveAttribute("aria-live", "off");
    await userEvent.click(button);
    expect(button).toHaveAccessibleName("Start rotation");
    expect(view()).toHaveAttribute("aria-live", "polite");
    unmount();
    setReducedMotion(true);
    render(list);
    expect(screen.queryByRole("button", { name: /rotation/ })).toBeNull();
  });

  it("asks for that button in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(rooms(3, { interval: 5000 }));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs a <CarouselRotation>"));
  });
});

describe("a Carousel on a server", () => {
  it("has its slides, its controls and the right dots without a script", () => {
    const html = renderToString(rooms(8, { perView: 3, defaultIndex: 2 }));
    expect(html.match(/data-slot="page-dots-item"/g)).toHaveLength(6);
    expect(html).toContain('aria-label="Next slide"');
    expect(html.match(/data-current=""/g)).toHaveLength(1);
    expect(html).not.toContain("inert");
    expect(html).not.toContain("invisible");
  });

  it("leaves it to the stylesheet where the number in view depends on the width", () => {
    const html = renderToString(rooms(3, { perView: { base: 1, lg: 3 } }));
    expect(html).toContain("--glowyx-carousel-controls-lg:var(--glowyx-at-lg) none");
    expect(html).toContain("[display:var(--glowyx-carousel-controls,none)]");
  });

  it("wakes up without a complaint", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.append(host);
    const list = rooms(4, { perView: { base: 1, lg: 3 }, defaultIndex: 1 });
    host.innerHTML = renderToString(list);
    const root = await act(async () => hydrateRoot(host, list));
    expect(error).not.toHaveBeenCalled();
    await act(async () => root.unmount());
    host.remove();
  });

  it.runIf(hasServerComponents)("counts slides from a server component", async () => {
    const inside = await fromServer(createElement(referenceTo(CarouselViewport), {}, ...slides(3)));
    render(
      <Carousel label="Rooms">
        {inside}
        <CarouselIndicator />
      </Carousel>,
    );
    expect(screen.getAllByRole("button", { name: /Go to/ })).toHaveLength(3);
  });

  it("counts them itself where the viewport is in a component of its own", () => {
    render(
      <Carousel label="Rooms">
        <Inside />
        <CarouselIndicator />
      </Carousel>,
    );
    expect(screen.getAllByRole("button", { name: /Go to/ })).toHaveLength(3);
  });

  it("warns of a component that draws several slides", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Carousel label="Rooms">
        <CarouselViewport>
          <Several />
        </CarouselViewport>
      </Carousel>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("each child has to be one slide"));
  });
});
