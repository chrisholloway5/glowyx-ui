import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { BrowserFrame, BrowserFrameScreen } from "./browser-frame.js";

const part = (name: string) =>
  document.querySelector(`[data-slot=browser-frame${name && `-${name}`}]`) as HTMLElement;

it("is a picture of a page: named by its label, and nothing in it can be reached", () => {
  render(
    <BrowserFrame label="The report page in a browser" address="app.example.com/reports">
      <BrowserFrameScreen>
        <button type="button">Export</button>
      </BrowserFrameScreen>
    </BrowserFrame>,
  );
  const picture = screen.getByRole("img", { name: "The report page in a browser" });
  const inert = screen.getByText("Export").closest("[inert]");
  expect(inert).not.toBeNull();
  // The name stands outside of what is inert, which nobody hears.
  expect(picture.contains(inert)).toBe(true);
  expect(picture.closest("[inert]")).toBeNull();
});

it("draws a bar that nobody can press or hear", () => {
  const { rerender } = render(
    <BrowserFrame address="https://app.example.com/a" controls="symbols" />,
  );
  const quiet = () => {
    expect(part("bar").querySelector("a,button,input,[tabindex],[role]")).toBeNull();
    for (const slot of ["controls", "middle"]) {
      expect(part(slot)).toHaveAttribute("aria-hidden", "true");
    }
  };
  quiet();
  rerender(<BrowserFrame bar="tabs" tabs={[{ title: "Reports" }, { title: "Mail" }]} />);
  quiet();
  expect(part("tab")).toHaveAttribute("data-current");
  rerender(<BrowserFrame bar="title" title="Ledger" />);
  quiet();
  expect(part("title")).toHaveTextContent("Ledger");
  rerender(<BrowserFrame bar="none" />);
  expect(part("bar")).toBeNull();
});

it("keeps the actions in reach", () => {
  render(
    <BrowserFrame label="A page" actions={<a href="/live">Open</a>}>
      <BrowserFrameScreen>Text</BrowserFrameScreen>
    </BrowserFrame>,
  );
  const action = screen.getByRole("link", { name: "Open" });
  expect(action.closest("[inert],[aria-hidden]")).toBeNull();
});

it.each([
  ["https://app.example.com/teams/42/settings", "app.example.com", "/teams/42", "/settings"],
  ["app.example.com/settings", "app.example.com", undefined, "/settings"],
  ["app.example.com/a/b?next=/c/d", "app.example.com", "/a", "/b?next=/c/d"],
  ["https://example.com/", "example.com", undefined, undefined],
  ["localhost:3000", "localhost:3000", undefined, undefined],
])("cuts %s only in its path", (address, host, middle, last) => {
  render(<BrowserFrame address={address} />);
  expect(part("host").textContent).toBe(host);
  expect(part("path")?.textContent).toBe(middle);
  expect(part("page")?.textContent).toBe(last);
});

it("holds live content with interactive", () => {
  render(
    <BrowserFrame label="The editor" interactive>
      <BrowserFrameScreen>
        <button type="button">Save</button>
      </BrowserFrameScreen>
    </BrowserFrame>,
  );
  expect(screen.getByRole("group", { name: "The editor" })).toContainElement(
    screen.getByRole("button", { name: "Save" }),
  );
  expect(document.querySelector("[inert]")).toBeNull();
});

it("is a group while it scrolls", () => {
  render(
    <BrowserFrame label="A long page">
      <BrowserFrameScreen scroll maxHeight={200}>
        <a href="#more">More</a>
      </BrowserFrameScreen>
    </BrowserFrame>,
  );
  const group = screen.getByRole("group", { name: "A long page" });
  expect(part("page").style.maxHeight).toBe("200px");
  expect(group.querySelector("[inert]")).not.toBeNull();
  expect(screen.queryByRole("img")).toBeNull();
});

it("shows another page in a frame that loads late", () => {
  const { rerender } = render(
    <BrowserFrame label="The help page">
      <BrowserFrameScreen pageSrc="/help" screenWidth={390} />
    </BrowserFrame>,
  );
  const frame = () => document.querySelector("iframe") as HTMLIFrameElement;
  expect(frame()).toHaveAttribute("src", "/help");
  expect(frame()).toHaveAttribute("loading", "lazy");
  expect(frame().closest("[inert]")).not.toBeNull();
  expect(part("page").style.width).toBe("390px");
  rerender(
    <BrowserFrame label="The help page" interactive>
      <BrowserFrameScreen pageSrc="/help" pageTitle="Help" />
    </BrowserFrame>,
  );
  expect(frame()).toHaveAttribute("title", "Help");
  expect(frame()).not.toHaveAttribute("tabindex");
});

it("knows its scale on the server, whatever the width", () => {
  const html = renderToString(
    <BrowserFrame address="example.com">
      <BrowserFrameScreen screenWidth={1280} ratio={16 / 10}>
        Hello
      </BrowserFrameScreen>
    </BrowserFrame>,
  );
  expect(html).toContain("transform:scale(tan(atan2(100cqw, 1280px)))");
  expect(html).toContain("width:1280px;height:800px");
});

it("darkens the bar alone, and takes classes, attributes and refs", () => {
  const frame = createRef<HTMLElement>();
  const page = createRef<HTMLElement>();
  render(
    <BrowserFrame ref={frame} finish="dark" className="mt-8" id="window">
      <BrowserFrameScreen ref={page} className="bg-card">
        Text
      </BrowserFrameScreen>
    </BrowserFrame>,
  );
  expect(part("bar")).toHaveClass("dark");
  expect(page.current?.closest(".dark")).toBeNull();
  expect(frame.current).toHaveClass("mt-8");
  expect(frame.current).toHaveAttribute("id", "window");
  expect(page.current).toHaveClass("bg-card");
});
