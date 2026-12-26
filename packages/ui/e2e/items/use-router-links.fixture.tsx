import { Menu, MenuContent, MenuLinkItem, MenuTrigger, useRouterLinks } from "glowyx-ui";
import { useEffect, useState } from "react";

/** A small app with a router of its own under /app: it writes the address and draws the page that belongs to it. */
export function App() {
  const [path, setPath] = useState("/");
  const [ready, setReady] = useState<string[]>([]);
  useEffect(() => {
    const read = () => setPath(location.pathname.replace(/^\/app/, "") || "/");
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  useRouterLinks(
    {
      push: (to) => {
        history.pushState(null, "", `/app${to}`);
        setPath(to);
      },
      prefetch: (to) => setReady((now) => [...now, to]),
    },
    { base: "/app" },
  );
  return (
    <>
      <h1>{path}</h1>
      <p>Ready: {ready.join(" ") || "nothing"}</p>
      <a href="/app/about">About</a>
      <a href="/app/prices?by=hour">Prices</a>
      <a href="/elsewhere">Elsewhere</a>
      <Menu>
        <MenuTrigger>Pages</MenuTrigger>
        <MenuContent>
          <MenuLinkItem href="/app/harbour">Harbour</MenuLinkItem>
        </MenuContent>
      </Menu>
    </>
  );
}
