import { type UseFaviconOptions, useFavicon } from "glowyx-ui";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    ask: (options: UseFaviconOptions) => void;
  }
}

/** Asks for what the test says. */
export function Mark() {
  const [options, setOptions] = useState<UseFaviconOptions>({});
  useFavicon(options);
  useEffect(() => {
    window.ask = setOptions;
  }, []);
  return <p>Page</p>;
}
