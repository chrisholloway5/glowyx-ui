import { isValidElement, lazy } from "react";
import { describe, expect, it } from "vitest";
import { fromServer, hasServerComponents } from "../../test/from-server.js";
import { isLink, unwrapElement } from "./unwrap-element.js";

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
