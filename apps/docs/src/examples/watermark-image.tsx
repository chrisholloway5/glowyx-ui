import { Watermark } from "glowyx-ui";

// Your own mark: a file in your app, or a small drawing like this one.
const lighthouse = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 9h6l2 12H7zM8 9V6l4-3 4 3v3M8 15h8M2 6l3 1M22 6l-3 1"/></svg>',
)}`;

export default function WatermarkImage() {
  return (
    <Watermark
      image={lighthouse}
      text="Proof"
      strength={0.12}
      className="w-full max-w-md overflow-hidden rounded-lg"
    >
      <div
        role="img"
        aria-label="The sun going down over a calm sea"
        className="aspect-video bg-linear-to-b from-[oklch(0.42_0.09_280)] via-[oklch(0.72_0.14_40)] to-[oklch(0.3_0.06_250)]"
      />
    </Watermark>
  );
}
