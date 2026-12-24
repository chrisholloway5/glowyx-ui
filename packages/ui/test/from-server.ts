import { lazy, type ReactElement, version } from "react";

/** Server components came with React 19: 18 doesn't draw what they hand over. */
export const hasServerComponents = !version.startsWith("18.");

/**
 * An element as a client component gets it from a server component, when its files are still on their
 * way: in React's own wrapper, which it draws like the element. `lazy` makes the same one.
 */
export async function fromServer<Props>(
  element: ReactElement<Props>,
): Promise<ReactElement<Props>> {
  const module = Promise.resolve({ default: element });
  const node = lazy(() => module as never) as unknown as {
    _init: (payload: unknown) => unknown;
    _payload: unknown;
  };
  try {
    // The first look asks for it, and throws until it has come.
    node._init(node._payload);
  } catch {}
  await module;
  return node as unknown as ReactElement<Props>;
}

/** A client component as a server component hands it over: a reference, which React looks up. */
export function referenceTo<Component>(component: Component): Component {
  const reference = {
    $$typeof: Symbol.for("react.lazy"),
    _payload: Promise.resolve(component),
    _init: () => component,
  };
  return reference as unknown as Component;
}
