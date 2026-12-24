import { TabNav, TabNavLink } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = ["Overview", "Activity", "Files", "Members", "Billing", "Security", "Settings"];
const pages = names.map((name) => ({ name, href: `#/${name.toLowerCase()}` }));

function Scene() {
  const [path, setPath] = useState("#/settings");
  return (
    <>
      <div style={{ height: 1200 }}>Above</div>
      <div data-testid="box" style={{ width: 800 }}>
        {(["scroll", "menu"] as const).map((overflow) => (
          <TabNav key={overflow} label={overflow} overflow={overflow}>
            {pages.map(({ name, href }) => (
              <TabNavLink
                key={href}
                href={href}
                current={href === path}
                onClick={(event) => {
                  if (!event.ctrlKey) setPath(href);
                }}
              >
                {name}
              </TabNavLink>
            ))}
          </TabNav>
        ))}
        <TabNav label="full" overflow="menu" fullWidth>
          {pages.map(({ name, href }) => (
            <TabNavLink key={href} href={href}>
              {name}
            </TabNavLink>
          ))}
        </TabNav>
        <TabNav label="two" overflow="menu">
          <TabNavLink href="#/long" current>
            A page with quite a long name
          </TabNavLink>
          <TabNavLink href="#/x">X</TabNavLink>
        </TabNav>
      </div>
      <div style={{ height: 1200 }}>Below</div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
