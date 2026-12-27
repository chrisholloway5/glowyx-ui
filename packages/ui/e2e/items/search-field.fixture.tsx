import { Dialog, DialogContent, DialogTitle, DialogTrigger, SearchField } from "glowyx-ui";
import { useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

function Late() {
  const [found, setFound] = useState("nothing yet");
  return (
    <>
      <SearchField aria-label="Late" delay={200} onSearch={setFound} />
      <output>{found}</output>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 20, justifyItems: "start", padding: 20 }}>
    <div style={{ display: "none" }}>
      <SearchField aria-label="Hidden" shortcut="/" />
    </div>
    <div style={{ width: 300 }}>
      <SearchField aria-label="Orders" shortcut="/" defaultValue="Blue mug" />
    </div>
    <div style={{ width: 120 }}>
      <SearchField aria-label="Narrow" shortcut="mod+k" />
    </div>
    <Dialog>
      <DialogTrigger>Add a person</DialogTrigger>
      <DialogContent>
        <DialogTitle>People</DialogTitle>
        <SearchField aria-label="People" />
      </DialogContent>
    </Dialog>
  </main>,
);

/** As a server sends it, before the page's script. A press on "Wake up" brings that. */
const late = document.createElement("div");
late.innerHTML = renderToString(<Late />);
const wake = document.createElement("button");
wake.textContent = "Wake up";
wake.onclick = () => hydrateRoot(late, <Late />);
document.body.append(late, wake);
