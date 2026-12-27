// A page with a sticky header, a list that scrolls by itself, and a panel that is fixed.
import { type ScrollToElementOptions, scrollToElement } from "glowyx-ui";
import { useEffect } from "react";

declare global {
  interface Window {
    /** Goes to an id; `within` is an id too. */
    go: (id: string, options?: ScrollToElementOptions, within?: string) => Promise<boolean>;
  }
}

const rows = Array.from({ length: 40 }, (_, i) => i + 1);

const list = (prefix: string) => (
  <div id={`${prefix}-list`} style={{ height: 200, overflowY: "auto" }}>
    {rows.map((row) => (
      <div key={row} id={`${prefix}-${row}`} style={{ height: 40 }}>
        Row {row}
      </div>
    ))}
  </div>
);

// Every link has a tabIndex, because Safari's Tab leaves out those without one.
export function Page() {
  useEffect(() => {
    window.go = (id, options, within) =>
      scrollToElement(id, {
        ...options,
        ...(within && { within: document.getElementById(within) }),
      });
  }, []);
  return (
    <>
      <header style={{ position: "sticky", top: 0, height: 60, background: "white", zIndex: 1 }}>
        <a tabIndex={0} href="#own-list">
          Rows
        </a>
      </header>
      <aside style={{ position: "fixed", insetInlineEnd: 0, top: 100, width: 200 }}>
        {list("fixed")}
      </aside>
      <div style={{ height: 900 }}>{list("own")}</div>
      <div id="picture" style={{ height: 0 }} />
      <h2 id="prices" style={{ margin: 0, height: 40, scrollMarginTop: 10 }}>
        Prices
      </h2>
      <a tabIndex={0} href="#terms">
        Terms
      </a>
      <div style={{ height: 3000 }} />
      <h2 id="terms">Terms</h2>
    </>
  );
}
