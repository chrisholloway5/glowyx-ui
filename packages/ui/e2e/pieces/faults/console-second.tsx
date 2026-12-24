import { useEffect } from "react";

/** All right alone. With another one on the page, it throws. */
export default function ConsoleSecond() {
  useEffect(() => {
    if (document.querySelectorAll("[data-only]").length > 1) throw new Error("only one at a time");
  }, []);
  return <p data-only="">Alone</p>;
}
