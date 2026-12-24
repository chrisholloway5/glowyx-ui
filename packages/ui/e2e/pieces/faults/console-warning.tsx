import { useEffect } from "react";

export default function ConsoleWarning() {
  useEffect(() => console.warn("this was not expected"), []);
  return <p>Warns</p>;
}
