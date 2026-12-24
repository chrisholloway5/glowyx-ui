import { useLayoutEffect } from "react";

/** React 18 warns about it on a server, and React 19 doesn't. */
export default function ServerLayoutEffect() {
  useLayoutEffect(() => {}, []);
  return <p>Fine in a browser</p>;
}
