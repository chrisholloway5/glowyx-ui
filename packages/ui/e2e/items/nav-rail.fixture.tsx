import {
  NavRail,
  NavRailContent,
  NavRailFooter,
  NavRailHeader,
  NavRailItem,
  NavRailPanel,
  type NavRailProps,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { type MouseEvent, useState } from "react";
import { createRoot } from "react-dom/client";

const many = Array.from({ length: 20 }, (_, index) => index + 1);

function Rail({ long = false, ...props }: NavRailProps & { long?: boolean }) {
  return (
    <NavRail {...props}>
      <NavRailHeader>Logo</NavRailHeader>
      <NavRailContent>
        <NavRailItem value="mail" label="Mail" />
        <NavRailItem value="files" label="Files" />
        <NavRailItem href="#long" label="Correspondence with the neighbouring municipalities" />
        {long &&
          many.map((each) => <NavRailItem key={each} href={`#${each}`} label={`No. ${each}`} />)}
      </NavRailContent>
      <NavRailFooter>
        <NavRailItem href="#settings" label="Settings" />
      </NavRailFooter>
      <NavRailPanel value="mail" label="Mail">
        {many.map((each) => (
          <a key={each} href={`#mail-${each}`} style={{ display: "block", height: 60 }}>
            Letter {each}
          </a>
        ))}
      </NavRailPanel>
      <NavRailPanel value="files" label="Files">
        <a href="#file">A file</a>
      </NavRailPanel>
    </NavRail>
  );
}

const scenes: Record<string, NavRailProps & { long?: boolean }> = {
  start: { defaultValue: "mail" },
  end: { defaultValue: "mail", side: "end" },
  long: { defaultValue: "mail", long: true },
  resizable: { defaultValue: "mail", resizable: true },
  bottom: { phone: "bottom", path: "/" },
};

/** Its links lead into the other area, and as with a router the page comes a moment later. */
function Routed() {
  const [value, setValue] = useState("mail");
  const follow = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a")) setTimeout(() => setValue("files"), 50);
  };
  return <Rail value={value} onClick={follow} />;
}

function Scene() {
  const [name, setName] = useState("start");
  const props = scenes[name];
  const rail = name === "routed" ? <Routed /> : <Rail key={name} {...props} />;
  return (
    <SidebarProvider>
      {props?.side !== "end" && rail}
      <main style={{ flex: 1, minWidth: 0 }}>
        <SidebarTrigger />
        {[...Object.keys(scenes), "routed"].map((each) => (
          <button key={each} type="button" onClick={() => setName(each)}>
            {`Scene ${each}`}
          </button>
        ))}
        <div style={{ height: 1200 }} />
      </main>
      {props?.side === "end" && rail}
    </SidebarProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
