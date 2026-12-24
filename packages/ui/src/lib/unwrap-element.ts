/**
 * Looks at an element that may come from a server component.
 * Kept free of "use client" so any module can import it.
 */
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";

/** React's own mark for what it still has to fetch. None of its public types has it. */
const LAZY = Symbol.for("react.lazy");

/**
 * An element that a server component hands over can arrive in a wrapper, on one render and not on the
 * next. React draws it like the element, but it shows neither a type nor props, so whoever looks at
 * them has to take the wrapper off first. Everything else is given back as it is.
 * https://github.com/react/react/issues/32392
 */
export function unwrapElement<Node>(node: Node): Node {
  if ((node as { $$typeof?: unknown } | null | undefined)?.$$typeof !== LAZY) return node;
  const inside: ReactNode[] = [];
  try {
    // Unlike `toArray` it leaves the key alone: another key would draw the element anew.
    Children.forEach(node as ReactNode, (child) => {
      inside.push(child);
    });
  } catch (thrown) {
    // React 19 throws what it waits for. React 18 has no such elements and complains, also about a
    // component that the app loads late: what is wrong with that, React says itself when it draws it.
    if (typeof (thrown as { then?: unknown } | null)?.then === "function") throw thrown;
    return node;
  }
  return inside.length === 1 ? (inside[0] as Node) : node;
}

/** What React keeps of a component until it is there, and how to ask for it. */
interface Reference {
  $$typeof?: unknown;
  _payload?: { then?: unknown } | null | undefined;
  _init?: ((payload: unknown) => unknown) | undefined;
}

/**
 * What draws an element, to compare with a component of ours. An element from a server component has a
 * reference in place of a client component. Where that is still on its way, React waits here as it
 * would to draw the element. A component that the app loads late stays what it is.
 */
export function typeOf(element: ReactElement): unknown {
  // An import that went wrong leaves nothing here, which React tells about when it draws the element.
  const type = element.type as unknown as Reference | null | undefined;
  const isReference =
    type?.$$typeof === LAZY &&
    typeof type._init === "function" &&
    typeof type._payload?.then === "function";
  return isReference ? type._init?.(type._payload) : type;
}

/** Whether `render` is a link: a plain one, or a router's, which has its address in `href` or `to`. */
export function isLink(render: unknown): render is ReactElement {
  const element = unwrapElement(render);
  if (!isValidElement<Record<string, unknown>>(element)) return false;
  return element.type === "a" || "href" in element.props || "to" in element.props;
}
