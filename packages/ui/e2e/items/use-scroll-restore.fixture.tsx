import { useScrollRestore } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const numbers = Array.from({ length: 40 }, (_, i) => i + 1);
const rows = (name: string) =>
  numbers.map((number) => (
    <p key={`${name} ${number}`} style={{ height: 40 }}>
      {name} {number}
    </p>
  ));

function usePath() {
  const [path, setPath] = useState("");
  useEffect(() => {
    const read = () => setPath(new URLSearchParams(location.search).get("page") ?? "inbox");
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  const go = (page: string) => {
    history.pushState(null, "", `?page=${page}`);
    setPath(page);
  };
  return [path, go] as const;
}

/** An app whose main part scrolls and stays, while a small router puts other pages into it. */
export function App({ late = 0 }: { late?: number }) {
  const main = useRef<HTMLElement>(null);
  const [path, go] = usePath();
  const [shown, setShown] = useState("");
  useScrollRestore(main);
  useEffect(() => {
    if (!late) return;
    setShown("");
    const timer = setTimeout(() => setShown(path), late);
    return () => clearTimeout(timer);
  }, [late, path]);
  return (
    <>
      <button type="button" onClick={() => go("letter")}>
        Letter
      </button>
      <main ref={main} style={{ height: 300, overflowY: "auto", scrollBehavior: "smooth" }}>
        {(late ? shown : path) ? rows(path) : <p>Loading</p>}
      </main>
    </>
  );
}

export function Late() {
  return <App late={400} />;
}
