import { LikeButton } from "glowyx-ui";

/** Alone in a box that would scroll at once if anything stuck out. */
export function InABox() {
  return (
    <div data-testid="box" style={{ overflow: "auto", width: "fit-content" }}>
      <LikeButton locale="en-US" />
    </div>
  );
}

/** In a font whose digits are all as wide as each other. */
export function Counting() {
  return (
    <p style={{ fontFamily: "Arial, sans-serif" }}>
      <LikeButton locale="en-US" defaultCount={1239} format={{ notation: "standard" }} />
      <span data-testid="after">beside it</span>
    </p>
  );
}

/** Arabic writes its thousands with a word, from right to left, and its numbers from left to right. */
export function RightToLeft() {
  return (
    <div dir="rtl">
      <LikeButton locale="ar-EG" defaultCount={0} />
      <LikeButton locale="ar-EG" count={12_400} />
      <LikeButton locale="ar-EG" defaultCount={1239} format={{ notation: "standard" }} />
    </div>
  );
}
