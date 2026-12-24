// Pictures as browsers meet them: use-image-status.spec.ts asks what the hook says of each. The one that
// was there before React is in the page's own HTML, and is taken over once it has loaded.
import { useImageStatus } from "glowyx-ui";
import { useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";

const svg = (size: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" ${size}><circle cx="5" cy="5" r="5"/></svg>`,
  )}`;
const good = svg('width="10" height="10"');
const sizeless = svg("");
const broken = "data:image/png;base64,AAAA";

function Photo({ id, src }: { id: string; src: string }) {
  const { status, ...image } = useImageStatus(src);
  return <img {...image} src={src} alt="" data-testid={id} data-status={status} />;
}

function Changing() {
  const [src, setSrc] = useState(good);
  return (
    <>
      <Photo id="changing" src={src} />
      <button type="button" onClick={() => setSrc(broken)}>
        Break
      </button>
      <button type="button" onClick={() => setSrc(sizeless)}>
        Mend
      </button>
    </>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = document.getElementById("root")!;
const drawn = document.createElement("div");
root.append(drawn);
createRoot(drawn).render(
  <>
    <Photo id="good" src={good} />
    <Photo id="sizeless" src={sizeless} />
    <Photo id="broken" src={broken} />
    <Changing />
  </>,
);

for (const [id, src] of Object.entries({ good, sizeless, broken })) {
  const box = document.createElement("div");
  const photo = <Photo id={`server-${id}`} src={src} />;
  box.innerHTML = renderToString(photo);
  root.append(box);
  // Long after the picture's own event has come and gone.
  setTimeout(() => hydrateRoot(box, photo), 300);
}
