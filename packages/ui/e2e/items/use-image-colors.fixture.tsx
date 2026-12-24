// A card for each address in `?src=`, as many times as it is given, tinted with the picture's colours.
import { useImageColors } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Card({ src }: { src: string }) {
  const { status, main, colors, style } = useImageColors(src);
  return (
    <article
      style={{
        ...style,
        background: "var(--glowyx-image-surface)",
        color: "var(--glowyx-image-ink)",
      }}
    >
      <output>{JSON.stringify({ status, main, shares: colors.map(({ share }) => share) })}</output>
    </article>
  );
}

// biome-ignore lint/style/noNonNullAssertion: the test puts it in the page.
createRoot(document.getElementById("root")!).render(
  new URLSearchParams(location.search).getAll("src").map((src, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes.
    <Card key={at} src={src} />
  )),
);
