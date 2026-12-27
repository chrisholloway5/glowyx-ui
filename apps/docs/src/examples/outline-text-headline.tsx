import { OutlineText } from "glowyx-ui";

export default function OutlineTextHeadline() {
  return (
    <h2 className="max-w-3xl text-balance font-extrabold text-5xl tracking-tight sm:text-7xl">
      {/* Contours need more room between the letters than solid ones do. */}
      Chairs made <OutlineText className="tracking-normal">slowly</OutlineText> and kept for good
    </h2>
  );
}
