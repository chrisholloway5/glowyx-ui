import {
  AppShell,
  AppShellBody,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  type AppShellProps,
  Sidebar,
  SidebarContent,
  SidebarTrigger,
} from "glowyx-ui";
import { useState } from "react";

const lines = Array.from({ length: 60 }, (_, index) => `Line ${index + 1}`);

interface SceneProps extends AppShellProps {
  hideOnScroll?: boolean;
}
function Scene({ hideOnScroll, ...props }: SceneProps) {
  const [banner, setBanner] = useState(false);
  return (
    <AppShell {...props}>
      <AppShellHeader hideOnScroll={hideOnScroll}>
        <SidebarTrigger />
        <button type="button" onClick={() => setBanner(true)}>
          Banner
        </button>
        {banner && (
          <p style={{ flexBasis: "100%", height: 40, margin: 0 }}>We are closed on Monday</p>
        )}
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Shop" width={200}>
          <SidebarContent>
            <a href="#orders">Orders</a>
          </SidebarContent>
        </Sidebar>
        <AppShellMain>
          {lines.map((line) => (
            <p key={line} style={{ margin: 0, height: 40 }}>
              <a href="#line" id={line.replace(" ", "-")}>
                {line}
              </a>
            </p>
          ))}
        </AppShellMain>
      </AppShellBody>
      <AppShellFooter sticky>
        <a href="#help">Help</a>
      </AppShellFooter>
    </AppShell>
  );
}

export const SidebarFirst = () => <Scene regionKey="f6" />;
export const HeaderFirst = () => <Scene layout="header-first" />;
export const Leaving = () => <Scene layout="header-first" hideOnScroll />;
export const Panes = () => <Scene scroll="main" />;
