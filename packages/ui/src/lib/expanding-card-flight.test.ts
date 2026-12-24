import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type MockAnimation, recordAnimate } from "../../test/observers.js";
import { createFlight } from "./expanding-card-flight.js";

const boxes: Record<string, [number, number, number, number]> = {};

/** A card with a picture in its upper half, and the view of it. */
function setUp() {
  Object.assign(boxes, {
    card: [100, 200, 200, 300],
    "card-picture": [100, 200, 200, 150],
    popup: [300, 50, 500, 600],
    surface: [300, 50, 500, 600],
    "view-picture": [300, 50, 500, 280],
    words: [320, 350, 460, 200],
  });
  document.body.innerHTML = `
    <div data-box="card" id="card" style="border-radius: 20px;">
      <div data-expanding-card-name="cover"><div data-box="card-picture"></div></div>
      <input type="radio" name="size" checked />
    </div>
    <div data-box="popup" style="border-radius: 24px;">
      <span data-box="surface"></span>
      <div data-expanding-card-name="cover"><div data-box="view-picture"></div></div>
      <div data-box="words">Words</div>
    </div>`;
  const find = (name: string) => document.querySelector(`[data-box=${name}]`) as HTMLElement;
  return { find, popup: find("popup"), card: find("card") as HTMLElement | null };
}

const options = { duration: 0.4, reduced: false };
let made: MockAnimation[];
const of = (el: Element) => made.filter(({ target }) => target === el);
const frames = (el: Element, name: string) =>
  of(el)
    .map(({ keyframes }) => keyframes as Keyframe[])
    .find(([first]) => first && name in first)
    ?.map((frame) => frame[name]);

beforeEach(() => {
  made = recordAnimate();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const lifted = (this as HTMLElement).style.position === "fixed";
    const [x, y, w, h] = boxes[this.getAttribute("data-box") ?? ""] ?? [0, 0, 0, 0];
    return new DOMRect(lifted ? 0 : x, lifted ? 0 : y, w, h);
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("createFlight", () => {
  it("takes the surface and the picture from the card's place to the view's, without a scale", () => {
    const { find, popup, card } = setUp();
    createFlight().go("in", { popup, card, ...options });
    expect(frames(find("surface"), "left")).toEqual(["100px", "300px"]);
    expect(frames(find("surface"), "width")).toEqual(["200px", "500px"]);
    expect(frames(find("view-picture"), "height")).toEqual(["150px", "280px"]);
    const names = made.flatMap(({ keyframes }) => (keyframes as Keyframe[]).flatMap(Object.keys));
    expect(names).not.toContain("scale");
    expect(names).not.toContain("transform");
  });

  it("keeps the card's corners on a picture that lies in them", () => {
    const { find, popup, card } = setUp();
    createFlight().go("in", { popup, card, ...options });
    expect(frames(find("view-picture"), "borderRadius")).toEqual([
      "20px 20px 0px 0px",
      "24px 24px 0px 0px",
    ]);
  });

  it("hides the card, keeps the room of the picture, and takes all of it back at the end", () => {
    const { find, popup, card } = setUp();
    const before = popup.outerHTML;
    const flight = createFlight();
    flight.go("in", { popup, card, ...options });
    expect(card).toHaveAttribute("data-away");
    expect(find("view-picture").parentElement?.style.height).toBe("280px");
    const clock = of(popup).at(-1) as MockAnimation;
    clock.onfinish?.call(clock as unknown as Animation, {} as AnimationPlaybackEvent);
    expect(popup.outerHTML.replaceAll(' style=""', "")).toBe(before);
    expect(card).toHaveAttribute("data-away");
    flight.stop();
    expect(card).not.toHaveAttribute("data-away");
  });

  it("copies the card without its ids and names, and out of reach", () => {
    const { find, popup, card } = setUp();
    createFlight().go("in", { popup, card, ...options });
    const copy = find("surface").firstElementChild;
    expect(copy).toHaveAttribute("inert");
    expect(copy).not.toHaveAttribute("id");
    expect(copy?.querySelector("input")).not.toHaveAttribute("name");
    expect(card?.querySelector("input")).toBeChecked();
  });

  it("reads anew where the card is on the way home", () => {
    const { find, popup, card } = setUp();
    const flight = createFlight();
    boxes.card = [100, 20, 200, 300];
    flight.go("out", { popup, card, ...options });
    expect(frames(find("surface"), "top")).toEqual(["50px", "20px"]);
  });

  it.each([
    ["is gone", () => null],
    [
      "is off screen",
      (card: HTMLElement | null) => {
        boxes.card = [100, 900, 200, 300];
        return card;
      },
    ],
    [
      "has left the page",
      (card: HTMLElement | null) => {
        card?.remove();
        return card;
      },
    ],
  ])("fades and shrinks a little when the card %s", (_, change) => {
    const { find, popup, card } = setUp();
    createFlight().go("out", { popup, card: change(card), ...options });
    expect(of(find("surface"))).toEqual([]);
    expect(frames(popup, "opacity")).toEqual(["1", 0]);
    expect(frames(popup, "scale")).toEqual(["1", "0.97"]);
  });

  it("only fades with reduced motion", () => {
    const { popup, card } = setUp();
    createFlight().go("in", { popup, card, duration: 0.4, reduced: true });
    expect(made).toHaveLength(1);
    expect(frames(popup, "opacity")).toEqual(["0", 1]);
    expect(card).not.toHaveAttribute("data-away");
  });

  it("turns round where it is, in less time", () => {
    const { find, popup, card } = setUp();
    const flight = createFlight();
    flight.go("in", { popup, card, ...options });
    const clock = of(popup).at(-1) as MockAnimation;
    clock.currentTime = 200;
    made.length = 0;
    // Half way, as the browser would measure it.
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementationOnce(
      () => new DOMRect(200, 125, 350, 450),
    );
    flight.go("out", { popup, card, ...options });
    expect(frames(find("surface"), "left")).toEqual(["200px", "100px"]);
    expect(of(find("surface"))[0]?.options).toMatchObject({ duration: 200 });
  });
});
