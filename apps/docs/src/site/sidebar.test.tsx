// @vitest-environment jsdom
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { doors, guides, nav } from "../generated/nav";
import { Sidebar } from "./sidebar";

let pathname = "/docs/vite/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const sidebar = () => <Sidebar guides={guides} doors={doors} categories={nav} />;

/** The list as the server wrote it, 400 px high, with the current link 900 px below its start. */
async function begin(scrolled: number) {
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = renderToString(sidebar());
  const list = box.querySelector("nav") as HTMLElement;
  list.scrollTop = scrolled;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this === list
      ? new DOMRect(0, 0, 200, 400)
      : new DOMRect(0, 900 - list.scrollTop, 200, 20);
  });
  const root = await act(async () => hydrateRoot(box, sidebar()));
  return { list, go: () => act(async () => root.render(sidebar())) };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  pathname = "/docs/vite/";
});

describe("Sidebar", () => {
  it("brings the link of the page into view", async () => {
    const { list } = await begin(0);
    expect(list.scrollTop).toBe(710);
  });

  it("stays where somebody scrolled it before the script was there, until the next page", async () => {
    const { list, go } = await begin(300);
    expect(list.scrollTop).toBe(300);
    pathname = "/docs/motion/";
    await go();
    expect(list.scrollTop).toBe(710);
  });
});
