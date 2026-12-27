import { describe, expect, it } from "vitest";
import { withStates } from "./piece.ts";
import { button } from "./small-kit.ts";
import { restingOnes, type State } from "./states.ts";

describe("the looks whose states are shown", () => {
  it("are those that differ in one property at most from the usual one, and not in their state", () => {
    const all = [
      { size: "sm", look: "plain", state: "default" },
      { size: "md", look: "plain", state: "default" },
      { size: "md", look: "soft", state: "default" },
      { size: "sm", look: "soft", state: "default" },
      { size: "md", look: "plain", state: "disabled" },
    ];
    const first = { size: "md", look: "plain", state: "default" };
    expect(restingOnes(all, first)).toEqual([0, 1, 2]);
  });
});

describe("the property for the state", () => {
  const look = (values: Record<string, string>, opacity: number, held?: State) => ({
    values,
    node: button([], { opacity }),
    ...(held && { held }),
  });

  it("is added when a state changes something, and rest is its default", () => {
    const looks = [look({ size: "md" }, 1), look({ size: "md", state: "hover" }, 0.9, "hover")];
    expect(withStates(looks, { size: "md" }).map(({ values }) => values)).toEqual([
      { size: "md", state: "default" },
      { size: "md", state: "hover" },
    ]);
  });

  it("goes on with the one that the component has", () => {
    const looks = [
      look({ state: "default" }, 1),
      look({ state: "disabled" }, 0.5),
      look({ state: "focus" }, 0.8, "focus"),
    ];
    expect(withStates(looks, {}).map(({ values }) => values.state)).toEqual([
      "default",
      "disabled",
      "focus",
    ]);
  });

  it("isn't there when nothing changes, and has no state that changes nothing", () => {
    const rest = look({ size: "md" }, 1);
    const same = look({ size: "md", state: "hover" }, 1, "hover");
    expect(withStates([rest, same], {})).toEqual([rest]);
    const pressed = look({ size: "md", state: "pressed" }, 0.7, "pressed");
    expect(withStates([rest, same, pressed], {}).map(({ values }) => values.state)).toEqual([
      "default",
      "pressed",
    ]);
  });
});
