import { SkipLink } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** Set before the script runs: several links instead of one. */
    several?: boolean;
  }
}

const links = [
  { href: "#main", label: "Skip to content" },
  { href: "#search", label: "Skip to search" },
  { href: "#contact", label: "Skip to the ways to reach us" },
];

/** A page with a header that sticks, over everything a page of an app may lift up to 50. */
function Page() {
  return (
    <>
      <SkipLink links={window.several ? links : undefined} />
      <header>
        <a href="#prices">Prices</a>
        <input id="search" aria-label="Search" />
      </header>
      <div className="room" />
      <main id="main">
        <h1>Guides</h1>
        <a href="#first">First guide</a>
        <div className="room" />
      </main>
      <footer id="contact">
        <a href="#mail">Mail</a>
      </footer>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
