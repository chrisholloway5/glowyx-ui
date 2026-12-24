/**
 * How a panel that opens and closes moves: its height over 150ms, clipped only while it does. At
 * rest nothing is cut off, so the focus ring of a field at the panel's edge is whole, with no
 * padding or margin of ours for the caller's own to meet. `overflow` changes at the end of opening
 * (`step-end`) and at the start of closing (`step-start`). A browser that can't time it like that
 * opens and closes the panel at once.
 * Kept free of "use client" so any module can import it.
 */
export const clipWhileMoving = [
  "overflow-visible transition-[height,overflow] [transition-behavior:normal,allow-discrete] duration-150",
  "ease-[cubic-bezier(0,0,0.2,1),step-end] data-ending-style:ease-[cubic-bezier(0,0,0.2,1),step-start]",
  "data-starting-style:overflow-hidden data-ending-style:overflow-hidden",
  "motion-reduce:transition-none not-supports-[transition-behavior:allow-discrete]:transition-none",
].join(" ");
