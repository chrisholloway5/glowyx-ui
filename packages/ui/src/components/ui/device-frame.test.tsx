import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { DeviceFrame, DeviceFrameScreen } from "./device-frame.js";

const part = (name: string) =>
  document.querySelector(`[data-slot=device-frame${name && `-${name}`}]`) as HTMLElement;

it("is a picture of an interface: named by its label, and nothing in it can be reached", () => {
  render(
    <DeviceFrame label="The inbox on a phone">
      <DeviceFrameScreen>
        <button type="button">Reply</button>
      </DeviceFrameScreen>
    </DeviceFrame>,
  );
  const picture = screen.getByRole("img", { name: "The inbox on a phone" });
  const inert = screen.getByText("Reply").closest("[inert]");
  expect(inert).not.toBeNull();
  // The name stands outside of what is inert, which nobody hears.
  expect(picture.contains(inert)).toBe(true);
  expect(picture.closest("[inert]")).toBeNull();
});

it("is decoration without a label", () => {
  render(
    <DeviceFrame>
      <DeviceFrameScreen>
        <p>Words nobody reads out</p>
      </DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText("Words nobody reads out").closest("[inert]")).not.toBeNull();
});

it("holds live content with interactive", () => {
  render(
    <DeviceFrame label="The settings" interactive>
      <DeviceFrameScreen>
        <button type="button">Save</button>
      </DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(screen.getByRole("group", { name: "The settings" })).toContainElement(
    screen.getByRole("button", { name: "Save" }),
  );
  expect(document.querySelector("[inert]")).toBeNull();
});

it("scrolls by keyboard while what is in it stays out of reach", () => {
  const { rerender } = render(
    <DeviceFrame label="A long page">
      <DeviceFrameScreen scroll>
        <a href="#more">More</a>
      </DeviceFrameScreen>
    </DeviceFrame>,
  );
  const scroller = screen.getByRole("img", { name: "A long page" });
  expect(scroller).toBe(part("scroller"));
  expect(scroller).toHaveAttribute("tabindex", "0");
  expect(scroller.querySelector("[inert]")).toContainElement(
    document.querySelector<HTMLElement>("a"),
  );
  // Without a name, a stop of Tab would say nothing.
  rerender(
    <DeviceFrame>
      <DeviceFrameScreen scroll>Text</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("scroller")).not.toHaveAttribute("tabindex");
  rerender(
    <DeviceFrame interactive>
      <DeviceFrameScreen scroll>Text</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("scroller")).not.toHaveAttribute("tabindex");
});

it("knows the scale of its content on the server", () => {
  const html = renderToString(
    <DeviceFrame size="md">
      <DeviceFrameScreen screenWidth={390}>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  // 240 px for 422 units, of which 390 are the screen.
  expect(html).toContain("scale(0.569)");
  expect(html).toContain("width:390px;height:844px");
  const laptop = renderToString(
    <DeviceFrame device="laptop" size="lg">
      <DeviceFrameScreen screenWidth={1280}>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(laptop).toContain("scale(0.421)");
});

it("leaves the content the room below the status bar, and shows the time it is given", () => {
  const { rerender } = render(
    <DeviceFrame statusBar={{ time: "07:15" }}>
      <DeviceFrameScreen screenWidth={390}>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("status-bar")).toHaveTextContent("07:15");
  expect(part("page").style.height).toBe("790px");
  rerender(
    <DeviceFrame statusBar>
      <DeviceFrameScreen>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("status-bar")).toHaveTextContent("10:24");
  rerender(
    <DeviceFrame device="laptop" statusBar>
      <DeviceFrameScreen>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("status-bar")).toBeNull();
});

it("swaps the sides of a phone and a tablet on their side, and of nothing else", () => {
  const { rerender } = render(
    <DeviceFrame orientation="landscape">
      <DeviceFrameScreen>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("screen").style.aspectRatio).toBe("844 / 390");
  expect(part("").style.getPropertyValue("--glowyx-device-width")).toBe("495px");
  rerender(
    <DeviceFrame orientation="landscape" device="watch">
      <DeviceFrameScreen>Hello</DeviceFrameScreen>
    </DeviceFrame>,
  );
  expect(part("screen").style.aspectRatio).toBe("198 / 242");
  expect(part("")).not.toHaveAttribute("data-orientation");
});

it("has a camera unless it is told not to, and a watch has none", () => {
  const { rerender } = render(
    <DeviceFrame>
      <DeviceFrameScreen />
    </DeviceFrame>,
  );
  expect(part("camera")).not.toBeNull();
  rerender(
    <DeviceFrame camera="none">
      <DeviceFrameScreen />
    </DeviceFrame>,
  );
  expect(part("camera")).toBeNull();
  rerender(
    <DeviceFrame device="watch">
      <DeviceFrameScreen />
    </DeviceFrame>,
  );
  expect(part("camera")).toBeNull();
});

it("passes on props, classes, styles and refs to both parts", () => {
  const frame = createRef<HTMLElement>();
  const view = createRef<HTMLElement>();
  render(
    <DeviceFrame ref={frame} id="frame" className="w-40" style={{ margin: 4 }}>
      <DeviceFrameScreen ref={view} id="screen" className="bg-primary" />
    </DeviceFrame>,
  );
  expect(frame.current).toHaveAttribute("id", "frame");
  expect(frame.current).toHaveClass("w-40");
  expect(frame.current).not.toHaveClass("w-(--glowyx-device-width)");
  expect(frame.current?.style.margin).toBe("4px");
  expect(view.current).toHaveAttribute("id", "screen");
  expect(view.current).toHaveClass("bg-primary");
});
