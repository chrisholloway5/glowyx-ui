import { expect, it } from "vitest";
import { plainTheme } from "./plain-code";

it("writes a theme as two blocks, the dark one with what differs", () => {
  expect(
    plainTheme([
      ["primary", "blue", "navy"],
      ["radius", "1rem"],
    ]),
  ).toBe(":root {\n  --primary: blue;\n  --radius: 1rem;\n}\n\n.dark {\n  --primary: navy;\n}");
});
