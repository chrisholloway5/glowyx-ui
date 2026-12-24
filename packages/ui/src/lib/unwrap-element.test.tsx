import { isValidElement, lazy, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fromServer, hasServerComponents, referenceTo } from "../../test/from-server.js";
import { isLink, typeOf, unwrapElement } from "./unwrap-element.js";

/** A wrapper that throws this when it is asked for what is in it. */
const onItsWay = (thrown: unknown) => ({
  $$typeof: Symbol.for("react.lazy"),
  _payload: null,
  _init() {
    throw thrown;
  },
});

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

  it("gives back what React can't look into", () => {
    const broken = onItsWay(new Error("Lost on the way"));
    expect(unwrapElement(broken)).toBe(broken);
    const Late = lazy(() => Promise.reject(new Error("Never comes")));
    // Not an element: React 18 refuses it, and React 19 asks for it.
    if (!hasServerComponents) expect(unwrapElement(Late)).toBe(Late);
  });

  it.runIf(hasServerComponents)("lets React wait for what is on its way", () => {
    const later = Promise.resolve();
    let thrown: unknown;
    try {
      unwrapElement(onItsWay(later));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBe(later);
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

  it("takes an element whose component wasn't found", () => {
    const element = { ...(<p>Docs</p>), type: undefined } as unknown as ReactElement;
    expect(typeOf(element)).toBeUndefined();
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
