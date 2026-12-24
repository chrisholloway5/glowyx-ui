import { useEffect, useState, useSyncExternalStore } from "react";
import { useListPlace } from "../../src/hooks/use-list-place.js";

const ALL = 96;
const names = Array.from({ length: ALL }, (_, i) => `Coat ${i + 1}`);

/** A list that loads 24 at a time, a little late, as from a server. */
function Coats({ onOpen }: { onOpen?: (href: string) => void }) {
  const [count, setCount] = useState(24);
  // What stands above the list has grown since: a pixel would lead to another product.
  const [banner, setBanner] = useState(0);
  useEffect(() => {
    if (sessionStorage.getItem("left")) setBanner(200);
  }, []);
  const load = (wanted: number) =>
    new Promise<void>((resolve) => {
      setTimeout(() => {
        setCount(wanted);
        resolve();
      }, 50);
    });
  const { restore, remember } = useListPlace({ key: "/coats", count, onNeed: load });
  return (
    <main>
      <div style={{ height: banner }} />
      <ul
        ref={restore}
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))",
        }}
      >
        {names.slice(0, count).map((name, i) => (
          <li key={name}>
            <a
              href={`?product=${i + 1}`}
              {...remember(i + 1)}
              style={{ display: "block", height: 240, border: "1px solid" }}
              onClick={(event) => {
                sessionStorage.setItem("left", "yes");
                if (!onOpen) return;
                event.preventDefault();
                onOpen(event.currentTarget.href);
              }}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => void load(count + 24)}>
        Load more
      </button>
    </main>
  );
}

const subscribe = (listener: () => void) => {
  addEventListener("popstate", listener);
  addEventListener("pushed", listener);
  return () => {
    removeEventListener("popstate", listener);
    removeEventListener("pushed", listener);
  };
};

const go = (href: string) => {
  history.pushState(null, "", href);
  dispatchEvent(new Event("pushed"));
  scrollTo(0, 0);
};

/** An app with a router of the smallest kind. */
export function App() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  const product = new URLSearchParams(search).get("product");
  if (!product) return <Coats onOpen={go} />;
  return (
    <main>
      <h1>Coat {product}</h1>
      <a
        href="?"
        onClick={(event) => {
          event.preventDefault();
          go(location.pathname);
        }}
      >
        All coats
      </a>
    </main>
  );
}

/** Real pages: each link loads a document. */
export function Pages() {
  return <Coats />;
}
