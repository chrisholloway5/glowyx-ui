import { isValidElement, lazy } from "react";
import { describe, expect, it, vi } from "vitest";
import { fromServer, hasServerComponents, referenceTo } from "../../test/from-server.js";
import { isLink, typeOf, unwrapElement } from "./unwrap-element.js";

describe("unwrapElement", () => {
  it.runIf(hasServerComponents)("gives the element itself, with its key", async () => {
    const link = (
      <a key="docs" href="/docs">
        Docs
      </a>
    );
    const node = await fromServer(link);
    expect(isValidElement(node)).toBe(false);
    expect(unwrapElement(node)).toBe(link);
  });

  it("gives everything else back as it is", () => {
    const element = <a href="/docs">Docs</a>;
    const draw = () => element;
    for (const node of [element, draw, "Docs", 0, null, undefined, false, [element]])
      expect(unwrapElement(node)).toBe(node);
  });

  it("leaves a component that is loaded late alone", () => {
    const Late = lazy(async () => ({ default: () => null }));
    const element = <Late />;
    expect(unwrapElement(element)).toBe(element);
  });
});

/** A router's own link has its address in `to`. */
const RouterLink = (_: { to: string }) => null;

describe("typeOf", () => {
  it("finds the component behind a reference from a server component", () => {
    const Reference = referenceTo(RouterLink);
    expect(typeOf(<Reference to="/docs" />)).toBe(RouterLink);
    expect(typeOf(<RouterLink to="/docs" />)).toBe(RouterLink);
    expect(typeOf(<p>Docs</p>)).toBe("p");
  });

  it("doesn't load a component that the app loads late", () => {
    const load = vi.fn(async () => ({ default: () => null }));
    const Late = lazy(load);
    expect(typeOf(<Late />)).toBe(Late);
    expect(load).not.toHaveBeenCalled();
  });
});

describe("isLink", () => {
  it("knows a plain link and a router's", () => {
    expect(isLink(<a href="/docs">Docs</a>)).toBe(true);
    expect(isLink(<RouterLink to="/docs" />)).toBe(true);
    expect(isLink(<button type="button">Docs</button>)).toBe(false);
    expect(isLink(() => null)).toBe(false);
    expect(isLink(undefined)).toBe(false);
  });

  it.runIf(hasServerComponents)("knows one that a server component hands over", async () => {
    expect(isLink(await fromServer(<a href="/docs">Docs</a>))).toBe(true);
    expect(isLink(await fromServer(<button type="button">Docs</button>))).toBe(false);
  });
});
