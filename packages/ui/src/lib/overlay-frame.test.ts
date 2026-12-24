import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { dialogClasses } from "./dialog-frame.js";
import { overlayFrameClasses as frame } from "./overlay-frame.js";

// How the parts scroll and where the lines show is in e2e/items/overlay-frame.spec.ts.
describe("overlayFrameClasses", () => {
  it.each(Object.entries(frame))(
    "%s loses no class of its own when they are merged",
    (_, classes) => {
      expect(cn(classes)).toBe(classes);
    },
  );

  it("goes together with the header and footer of the dialogs", () => {
    expect(cn(dialogClasses.header, frame.head, frame.headDivided)).toBe(
      `${dialogClasses.header} ${frame.head} ${frame.headDivided}`,
    );
    expect(cn(dialogClasses.footer, frame.foot, frame.footDivided)).toBe(
      `${dialogClasses.footer} ${frame.foot} ${frame.footDivided}`,
    );
  });

  it("gives way to a height and a padding of the user's own", () => {
    expect(cn(frame.window, "max-h-96").split(" ")).not.toContain("max-h-[100cqh]");
    expect(cn(frame.head, "px-8").split(" ")).not.toContain("px-6");
  });
});
