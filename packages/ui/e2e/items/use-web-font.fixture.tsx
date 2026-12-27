import { Button, useWebFont } from "glowyx-ui";
import { useState } from "react";

const source = ({ family, weight }: { family: string; weight: number }) =>
  `/fonts/${family.replace(" ", "-")}-${weight}.woff2`;

/** Has no address at first, as when the list of files couldn't be had. */
let asked = 0;
const lateSource: typeof source = (font) => (asked++ === 0 ? (null as never) : source(font));

function Line({ family, when }: { family: string; when?: boolean }) {
  const { status, fontFamily, retry } = useWebFont(family, {
    source: family === "Story" ? lateSource : source,
    when,
  });
  return (
    <p>
      <span data-line={family} data-status={status} style={{ fontFamily, fontSize: 40 }}>
        Hamburg
      </span>
      {status === "error" && <Button onClick={retry}>Try again</Button>}
    </p>
  );
}

export function Twice() {
  return (
    <main>
      <Line family="Quay" />
      <Line family="Quay" />
    </main>
  );
}

export function Eight() {
  return (
    <main>
      {Array.from({ length: 8 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: they never change
        <Line key={i} family={`Font ${i}`} />
      ))}
    </main>
  );
}

export function Later() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <main>
      <Button onClick={() => setIsOpen(true)}>Open</Button>
      <Line family="Story" when={isOpen} />
    </main>
  );
}
